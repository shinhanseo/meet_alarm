import ActivityKit
import SwiftUI
import WidgetKit

private let ink = Color(red: 0.10, green: 0.12, blue: 0.16)

private struct Bear: View {
  let due: Bool
  let size: CGFloat
  var body: some View {
    Image((due ? "camera" : "hurry") + (size < 40 ? "20" : "60"))
      .resizable().scaledToFit().frame(width: size, height: size)
      .accessibilityHidden(true)
  }
}

private struct Panel: View {
  let state: GomAttributes.ContentState
  let due: Bool
  var body: some View {
    VStack(spacing: 8) {
      HStack {
        VStack(alignment: .leading, spacing: 4) {
          Text("출발했곰  ·  " + state.destination).font(.system(size: 14, weight: .medium))
            .lineLimit(1).opacity(0.78)
          if due {
            Text("지금 출발하세요").font(.system(size: 23, weight: .bold))
          } else {
            HStack(alignment: .firstTextBaseline, spacing: 7) {
              Text("출발까지").font(.system(size: 17, weight: .bold))
              Text(timerInterval: state.start...state.departure, countsDown: true)
                .monospacedDigit().font(.system(size: 28, weight: .bold))
            }
          }
        }.minimumScaleFactor(0.72).lineLimit(1)
        Spacer(minLength: 4)
        Bear(due: due, size: 63)
      }
      if due {
        Label("신발 사진으로 출발 인증하기  ›", systemImage: "camera")
          .font(.system(size: 14, weight: .semibold)).frame(maxWidth: .infinity)
          .padding(.vertical, 9).foregroundStyle(.white).background(ink, in: Capsule())
      } else {
        ProgressView(timerInterval: state.start...state.departure, countsDown: false) {
          EmptyView()
        } currentValueLabel: { EmptyView() }.tint(ink)
        HStack {
          Text("준비 시작")
          Spacer()
          Text(state.departure, style: .time) + Text(" 출발")
        }.font(.system(size: 12, weight: .semibold))
      }
    }.padding(.horizontal, 19).padding(.vertical, 13)
      .foregroundStyle(ink).activityBackgroundTint(Color(red: 0.98, green: 0.98, blue: 0.97))
  }
}

@main
struct GomWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: GomAttributes.self) { context in
      Panel(state: context.state, due: context.isStale)
        .widgetURL(link(context.attributes))
    } dynamicIsland: { context in
      let state = context.state
      let due = context.isStale
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          VStack(alignment: .leading, spacing: 5) {
            Text("출발했곰  ·  " + state.destination).font(.caption).lineLimit(1).foregroundStyle(.secondary)
            if due { Text("지금 출발하세요").font(.headline) }
            else {
              Text(timerInterval: state.start...state.departure, countsDown: true)
                .font(.title.bold()).monospacedDigit().frame(width: 135, alignment: .leading)
            }
          }.padding(.leading, 8)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Bear(due: due, size: 56).padding(.trailing, 8)
        }
        DynamicIslandExpandedRegion(.bottom) {
          if due { Label("신발 사진으로 출발 인증하기  ›", systemImage: "camera").font(.subheadline.bold()) }
          else {
            VStack {
              ProgressView(timerInterval: state.start...state.departure, countsDown: false) {
                EmptyView()
              } currentValueLabel: { EmptyView() }.tint(.white)
              HStack {
                Text("준비 시작")
                Spacer()
                Text(state.departure, style: .time) + Text(" 출발")
              }.font(.caption)
            }.padding(.horizontal, 8)
          }
        }
      } compactLeading: {
        Bear(due: due, size: 25)
      } compactTrailing: {
        if due { Text("출발").font(.caption.bold()) }
        else {
          Text(timerInterval: state.start...state.departure, countsDown: true)
            .font(.system(size: 13, weight: .semibold)).monospacedDigit()
            .minimumScaleFactor(0.75).frame(width: 54)
        }
      } minimal: {
        Bear(due: due, size: 24)
      }.widgetURL(link(context.attributes)).keylineTint(.white.opacity(0.45))
    }
  }

  private func link(_ attributes: GomAttributes) -> URL? {
    URL(string: "\(attributes.scheme)://live/\(attributes.token.uuidString)")
  }
}
