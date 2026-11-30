Pod::Spec.new do |s|
  s.name         = "AttributionBridge"
  s.version      = "0.1.0"
  s.summary      = "ATT prompt and Meta config check for Vidrip Party"
  s.homepage     = "https://vidrip.app"
  s.license      = { :type => "MIT" }
  s.author       = { "Vidrip" => "dev@vidrip.app" }
  s.platforms    = { :ios => "13.0" }
  s.source       = { :path => "." }
  s.source_files = "*.{h,m}"
  s.requires_arc = true
  s.dependency "React-Core"
  s.frameworks = "AppTrackingTransparency"
end
