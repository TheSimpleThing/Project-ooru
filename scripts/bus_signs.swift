// swift scripts/bus_signs.swift from the project root
import AppKit
let bitmap = NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:2048,pixelsHigh:2048,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep:bitmap)
func panel(_ i:Int,_ text:String,_ color:Int) {
    let w = i < 0 ? 2048 : 512
    let x = i < 0 ? 0 : i%4*512
    let y = i < 0 ? 1792 : 1664-i/4*128
    NSColor(red:CGFloat(color>>16)/255, green:CGFloat(color>>8&255)/255,blue:CGFloat(color&255)/255,alpha:1).setFill()
    NSRect(x:x,y:y,width:w,height:i<0 ? 256:128).fill()
    let lines=text.components(separatedBy:"|")
    for (j,line) in lines.enumerated() {
        let font=NSFont(name:"TamilSangamMN-Bold",size:96) ?? NSFont.boldSystemFont(ofSize:96)
        let attr:[NSAttributedString.Key:Any]=[.font:font,.foregroundColor:NSColor(red:1,green:0.97,blue:0.87,alpha:1)]
        let size=line.size(withAttributes:attr)
        let scale=min(110/size.height,CGFloat(w-28)/size.width)
        let t=NSAffineTransform()
        NSGraphicsContext.saveGraphicsState()
        t.translateX(by:CGFloat(x+w/2)-size.width*scale/2,yBy:CGFloat(y+(lines.count-1-j)*128+64)-size.height*scale/2)
        t.scale(by:scale)
        t.concat()
        line.draw(at:.zero,withAttributes:attr)
        NSGraphicsContext.restoreGraphicsState()
    }
}
panel(-1,"மோகனூர் பேரூராட்சி|பெருந்தலைவர் காமராஜர் பேருந்து நிலையம்",0x144d86)
for (i,name) in ["நாமக்கல்","திருச்சி","காட்டுப்புத்தூர்","கரூர்","வாங்கல்","வேலூர்","சேலம்","நாமக்கல்","கரூர்","திருச்சி"].enumerated(){
    panel(i,"\(i+1)   "+name,0x25384b)
}
for (i,name) in ["மலர் நிலையம்","பழக்கடை","ஓட்டல் காவேரி","கழிப்பறை","ஓய்விடம்","தேநீர்","சரண் மொபைல்ஸ்","குளிர்பானம்","மிட்டாய் கடை","புத்தக நிலையம்","மோகனூர்","நாமக்கல்","கரூர்","சேலம்"].enumerated(){
    panel(10+i,name,[0xaa4037,0x217168,0x943957,0x20538b][i%4])
}
try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"art/blender/landmarks/signs/bus_signs.png"))
