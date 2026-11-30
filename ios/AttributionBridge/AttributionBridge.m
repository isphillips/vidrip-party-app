#import "AttributionBridge.h"
#import <AppTrackingTransparency/AppTrackingTransparency.h>

// Credentials live in Info.plist (FacebookAppID / FacebookClientToken), not in the JS bundle. Meta's initializeSDK raises on a
// missing app id, so JS asks first. The ATT answer gates IDFA matching: JS hands it to the Meta SDK.
@implementation AttributionModule

RCT_EXPORT_MODULE(Attribution);

+ (BOOL)requiresMainQueueSetup { return NO; }

static NSString *plistString(NSString *key)
{
  id v = [[NSBundle mainBundle] objectForInfoDictionaryKey:key];
  NSString *s = [v isKindOfClass:[NSString class]] ? [(NSString *)v stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet] : @"";
  return s.length > 0 ? s : nil;
}

RCT_EXPORT_METHOD(getConfig:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
{
  resolve(@{ @"meta": @(plistString(@"FacebookAppID") != nil && plistString(@"FacebookClientToken") != nil) });
}

RCT_EXPORT_METHOD(requestTrackingPermission:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
{
  if (@available(iOS 14, *)) {
    dispatch_async(dispatch_get_main_queue(), ^{
      [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:^(ATTrackingManagerAuthorizationStatus status) {
        NSString *result;
        switch (status) {
          case ATTrackingManagerAuthorizationStatusAuthorized:  result = @"authorized"; break;
          case ATTrackingManagerAuthorizationStatusDenied:      result = @"denied"; break;
          case ATTrackingManagerAuthorizationStatusRestricted:  result = @"restricted"; break;
          default:                                              result = @"not-determined"; break;
        }
        resolve(result);
      }];
    });
  } else {
    resolve(@"unavailable");
  }
}

@end
