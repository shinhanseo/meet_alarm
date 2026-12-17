import ActivityKit
import Foundation

@available(iOS 16.2, *)
struct GomAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    let destination: String
    let start: Date
    let departure: Date
  }
  let appointmentID: String
  let token: UUID
  let scheme: String
}
