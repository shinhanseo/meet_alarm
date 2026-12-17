#import <React/RCTBridgeModule.h>
@interface RCT_EXTERN_MODULE(GomLiveBridge, NSObject)
RCT_EXTERN_METHOD(sync:(NSArray *)plans action:(NSString *)action resolver:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
@end
