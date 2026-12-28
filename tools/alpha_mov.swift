// HEVC mit Alpha für Safari, über AVFoundation (hevc_videotoolbox aus ffmpeg liefert Dateien, die Safari ablehnt).
// Bildfolge RGBA (nicht vormultipliziert) von der Standardeingabe. Aufruf: alpha_mov <breite> <höhe> <bilder/s> <bit/s> <ziel.mov>
import AVFoundation
import VideoToolbox
let a = CommandLine.arguments, w = Int(a[1])!, h = Int(a[2])!, fps = Double(a[3])!, rate = Int(a[4])!
let ziel = URL(fileURLWithPath: a[5]); try? FileManager.default.removeItem(at: ziel)
let s = try! AVAssetWriter(outputURL: ziel, fileType: .mov); s.shouldOptimizeForNetworkUse = true
let k: [String: Any] = [AVVideoAverageBitRateKey: rate, AVVideoMaxKeyFrameIntervalKey: 240, kVTCompressionPropertyKey_TargetQualityForAlpha as String: 0.5]
let e = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.hevcWithAlpha, AVVideoWidthKey: w, AVVideoHeightKey: h, AVVideoCompressionPropertiesKey: k])
e.expectsMediaDataInRealTime = false
let p = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: e, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h])
s.add(e); guard s.startWriting() else { fatalError("\(s.error!)") }; s.startSession(atSourceTime: .zero)
var n = 0
while true {
  let d = FileHandle.standardInput.readData(ofLength: w * h * 4); if d.count < w * h * 4 { break }
  while !e.isReadyForMoreMediaData { usleep(2000) }
  var b: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, p.pixelBufferPool!, &b)
  CVPixelBufferLockBaseAddress(b!, []); let z = CVPixelBufferGetBaseAddress(b!)!.assumingMemoryBound(to: UInt8.self), zeile = CVPixelBufferGetBytesPerRow(b!)
  d.withUnsafeBytes { (q: UnsafeRawBufferPointer) in for y in 0..<h { for x in 0..<w {
    let i = (y * w + x) * 4, o = y * zeile + x * 4, al = Int(q[i + 3])
    z[o] = UInt8(Int(q[i + 2]) * al / 255); z[o + 1] = UInt8(Int(q[i + 1]) * al / 255); z[o + 2] = UInt8(Int(q[i]) * al / 255); z[o + 3] = UInt8(al)
  } } }
  CVPixelBufferUnlockBaseAddress(b!, [])
  if !p.append(b!, withPresentationTime: CMTime(value: Int64(Double(n) * 60000 / fps), timescale: 60000)) { fatalError("\(s.error!)") }
  n += 1
}
e.markAsFinished(); s.endSession(atSourceTime: CMTime(value: Int64(Double(n) * 60000 / fps), timescale: 60000))
let f = DispatchSemaphore(value: 0); s.finishWriting { f.signal() }; f.wait()
if s.status != .completed { fatalError("\(s.error!)") }
