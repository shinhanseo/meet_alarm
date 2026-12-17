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
      do { resolve(try await self.apply(plans, action)) }
      catch { reject("LIVE", error.localizedDescription, error) }
    }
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
