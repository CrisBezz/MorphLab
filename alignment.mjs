// Reference positions are in source image pixels; projection is in CSS pixels.
export function centeredReference(imageWidth,imageHeight,width,height) {
  const scale=Math.min(width/imageWidth,height/imageHeight);
  return {x:(width-imageWidth*scale)/2,y:(height-imageHeight*scale)/2,scale};
}

export function referencePoint(point,rect,imageWidth,imageHeight) {
  const x=(point.x-rect.x)/rect.scale,y=(point.y-rect.y)/rect.scale;
  return x>=0&&x<=imageWidth&&y>=0&&y<=imageHeight?{x,y}:null;
}

export function alignReference(crown,soles,projection,minDistance=1) {
  const span=soles.y-crown.y,height=projection.bottom-projection.top;
  if(!Number.isFinite(span)||!Number.isFinite(height)||span<minDistance||height<=0)return null;
  const scale=height/span;
  return {scale,x:projection.centerX-(crown.x+soles.x)*scale/2,y:projection.top-crown.y*scale};
}
