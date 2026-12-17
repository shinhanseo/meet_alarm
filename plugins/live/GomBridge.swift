import ActivityKit
import Foundation
import React

@objc(GomLiveBridge)
final class GomLiveBridge: NSObject {
  @MainActor private static var triedDemo = false
  @MainActor static var pending: UUID?
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @MainActor static func capture(_ url: URL?) -> Bool {
    guard let url, url.host == "live", let token = UUID(uuidString: url.lastPathComponent) else { return false }
    pending = token
    return true
  }

  @objc(sync:action:resolver:rejecter:)
  func sync(_ plans: [[String: Any]], action: String,
            resolver resolve: @escaping RCTPromiseResolveBlock,
            rejecter reject: @escaping RCTPromiseRejectBlock) {
    Task { @MainActor in
      guard #available(iOS 16.2, *) else { resolve(nil); return }
      if #available(iOS 26.0, *) {
        resolve(await self.reconcile(plans, action))
        return
      }
      do { resolve(try await self.apply(plans, action)) }
      catch { reject("LIVE", error.localizedDescription, error) }
    }
  }

  @available(iOS 26.0, *)
  @MainActor private func reconcile(_ plans: [[String: Any]], _ action: String) async -> [String: Any] {
    typealias Live = Activity<GomAttributes>
    let defaults = UserDefaults.standard
    let key = "gom.live.auto"
    if action == "enable" || action == "disable" { defaults.set(action == "enable", forKey: key) }
    let enabled = defaults.object(forKey: key) as? Bool ?? true
    let allowed = ActivityAuthorizationInfo().areActivitiesEnabled
    let now = Date()
    let token = Self.pending
    Self.pending = nil
    var tapped = ""
    var active = ""
    var retained = Set<String>()
    var nextRefresh: Date?
    var failed = 0
    let test = Bundle.main.bundleIdentifier?.hasSuffix(".gomtest") == true
    let candidates = plans.compactMap { plan -> (id: String, name: String, date: Date)? in
      guard let id = plan["id"] as? String, let name = plan["name"] as? String,
            let ms = plan["date"] as? Double, ms.isFinite else { return nil }
      return (id, name, Date(timeIntervalSince1970: ms / 1000))
    }.sorted { $0.date < $1.date }

    func track(_ id: String, _ departure: Date, _ pending: Bool) {
      retained.insert(id)
      if !pending && active.isEmpty { active = id }
      let next = pending ? departure.addingTimeInterval(-1800) : departure.addingTimeInterval(300)
      nextRefresh = min(nextRefresh ?? next, next)
    }

    // Release obsolete reservations before requesting new ones. Never treat a pending
    // activity as the single currently active trip.
    for live in Live.activities {
      let id = live.attributes.appointmentID
      let state = live.content.state
      let valid = candidates.contains {
        $0.id == id && $0.name == state.destination && $0.date == state.departure
      }
      guard enabled, allowed, valid, !retained.contains(id),
            state.departure.addingTimeInterval(300) > now else {
        await live.end(nil, dismissalPolicy: .immediate)
        continue
      }
      if live.attributes.token == token { tapped = id }
      track(id, state.departure, live.activityState == .pending)
    }

    if enabled && allowed {
      for plan in candidates where plan.date > now && !retained.contains(plan.id) {
        let start = plan.date.addingTimeInterval(-1800)
        let attrs = GomAttributes(appointmentID: plan.id, token: UUID(),
                                  scheme: test ? "meetalarmgomtest" : "meetalarm")
        let state = GomAttributes.ContentState(destination: plan.name, start: start, departure: plan.date)
        let content = ActivityContent(state: state, staleDate: plan.date)
        do {
          let live: Live
          if start > Date() {
            let alert = AlertConfiguration(title: "출발 30분 전", body: "잠금 화면에서 남은 시간을 확인하세요.", sound: .default)
            live = try Live.request(attributes: attrs, content: content, pushType: nil,
                                    style: .standard, alertConfiguration: alert, start: start)
          } else {
            live = try Live.request(attributes: attrs, content: content, pushType: nil)
          }
          track(plan.id, plan.date, live.activityState == .pending)
        } catch {
          failed += 1
          if test { NSLog("GomLive request failed: %@", error.localizedDescription) }
        }
      }
    }
    return ["automatic": true, "enabled": enabled, "allowed": allowed, "active": active,
            "tapped": tapped, "failed": failed, "count": retained.count,
            "deadline": (nextRefresh?.timeIntervalSince1970 ?? 0) * 1000]
  }

  @available(iOS 16.2, *)
  @MainActor private func apply(_ plans: [[String: Any]], _ action: String) async throws -> [String: Any] {
    typealias Live = Activity<GomAttributes>
    let test = Bundle.main.bundleIdentifier?.hasSuffix(".gomtest") == true
    let now = Date()
    let token = Self.pending
    Self.pending = nil
    var tapped = ""
    var active = ""
    var deadline: Double = 0
    var items = plans
    let demo = "__demo__"
    var action = action
    if test && !Self.triedDemo && ProcessInfo.processInfo.arguments.contains("-GomPreview") {
      Self.triedDemo = true
      if Live.activities.isEmpty { action = demo }
    }
    if test && action == demo {
      items.append(["id": demo, "name": "강남역 · 체험", "date": now.addingTimeInterval(120).timeIntervalSince1970 * 1000])
    }
    for live in Live.activities {
      let id = live.attributes.appointmentID
      let state = live.content.state
      let plan = items.first { $0["id"] as? String == id }
      let end = state.departure.addingTimeInterval(300)
      let valid = (test && id == demo) || (plan?["date"] as? Double == state.departure.timeIntervalSince1970 * 1000 && plan?["name"] as? String == state.destination)
      if live.attributes.token == token && valid && end > now {
        tapped = id
      }
      if action == "stop" || !valid || end <= now || (!action.isEmpty && action != id) {
        await live.end(nil, dismissalPolicy: .immediate)
      } else {
        active = id
        deadline = end.timeIntervalSince1970 * 1000
      }
    }
    if active.isEmpty, !action.isEmpty, action != "stop",
       let plan = items.first(where: { $0["id"] as? String == action }),
       let name = plan["name"] as? String, let ms = plan["date"] as? Double {
      let date = Date(timeIntervalSince1970: ms / 1000)
      guard date > now, date.timeIntervalSince(now) <= 7 * 3600 else {
        throw NSError(domain: "GomLive", code: 1, userInfo: [NSLocalizedDescriptionKey: "출발 7시간 전부터 시작할 수 있어요."])
      }
      guard ActivityAuthorizationInfo().areActivitiesEnabled else {
        throw NSError(domain: "GomLive", code: 2, userInfo: [NSLocalizedDescriptionKey: "iPhone 설정에서 출발했곰의 실시간 현황을 켜주세요."])
      }
      let attributes = GomAttributes(appointmentID: action, token: UUID(), scheme: test ? "meetalarmgomtest" : "meetalarm")
      let state = GomAttributes.ContentState(destination: name, start: now, departure: date)
      let content = ActivityContent(state: state, staleDate: date)
      let live = try Live.request(attributes: attributes, content: content, pushType: nil)
      if test { NSLog("GomLive started: %@", live.id) }
      active = live.attributes.appointmentID
      deadline = ms + 300000
    }
    return ["active":active, "tapped":tapped, "deadline":deadline, "test":test]
  }
}
