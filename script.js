
"use strict";
var $=function(id){return document.getElementById(id)};
var KEY="tousi099_settings";
/* ---- pure pixel functions: img = {data:Uint8ClampedArray,width,height} ---- */
function cloneImg(img){return{data:new Uint8ClampedArray(img.data),width:img.width,height:img.height}}
function grayValue(d,i){return 0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]}
function applyGrayscale(img){var o=cloneImg(img);for(var i=0;i<o.data.length;i+=4){var g=grayValue(o.data,i);o.data[i]=o.data[i+1]=o.data[i+2]=g}return o}
function applyInvert(img){var o=cloneImg(img);for(var i=0;i<o.data.length;i+=4){o.data[i]=255-o.data[i];o.data[i+1]=255-o.data[i+1];o.data[i+2]=255-o.data[i+2]}return o}
function applyThreshold(img,level){var o=cloneImg(img);for(var i=0;i<o.data.length;i+=4){var v=grayValue(o.data,i)>=level?255:0;o.data[i]=o.data[i+1]=o.data[i+2]=v}return o}
function applyBrightnessContrast(img,brightness,contrast){
 var o=cloneImg(img),f=(259*(contrast+255))/(255*(259-contrast));
 for(var i=0;i<o.data.length;i+=4)for(var c=0;c<3;c++){
  o.data[i+c]=f*(o.data[i+c]-128)+128+brightness;
 }
 return o;
}
function applyBlur(img,radius){
 var w=img.width,h=img.height,src=img.data,o=cloneImg(img);
 for(var y=0;y<h;y++)for(var x=0;x<w;x++){
  var r=0,g=0,b=0,n=0;
  for(var dy=-radius;dy<=radius;dy++)for(var dx=-radius;dx<=radius;dx++){
   var xx=Math.min(w-1,Math.max(0,x+dx)),yy=Math.min(h-1,Math.max(0,y+dy));
   var i=(yy*w+xx)*4;r+=src[i];g+=src[i+1];b+=src[i+2];n++;
  }
  var j=(y*w+x)*4;o.data[j]=r/n;o.data[j+1]=g/n;o.data[j+2]=b/n;
 }
 return o;
}
function applyEdge(img){
 var w=img.width,h=img.height,gray=new Float32Array(w*h),o=cloneImg(img);
 for(var i=0,p=0;i<img.data.length;i+=4,p++)gray[p]=grayValue(img.data,i);
 function at(x,y){x=Math.min(w-1,Math.max(0,x));y=Math.min(h-1,Math.max(0,y));return gray[y*w+x]}
 for(var y=0;y<h;y++)for(var x=0;x<w;x++){
  var gx=-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1)+at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1);
  var gy=-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1)+at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1);
  var mag=Math.min(255,Math.sqrt(gx*gx+gy*gy));
  var j=(y*w+x)*4;o.data[j]=o.data[j+1]=o.data[j+2]=mag;o.data[j+3]=255;
 }
 return o;
}
function histogram(img){
 var bins=new Array(256).fill(0);
 for(var i=0;i<img.data.length;i+=4)bins[Math.round(grayValue(img.data,i))]++;
 return bins;
}
function imageStats(img){
 var n=img.width*img.height,sum=0,min=255,max=0;
 for(var i=0;i<img.data.length;i+=4){var g=grayValue(img.data,i);sum+=g;if(g<min)min=g;if(g>max)max=g}
 var mean=sum/n,varSum=0;
 for(var j=0;j<img.data.length;j+=4){var d=grayValue(img.data,j)-mean;varSum+=d*d}
 return{width:img.width,height:img.height,pixels:n,mean:Math.round(mean*10)/10,
  std:Math.round(Math.sqrt(varSum/n)*10)/10,min:Math.round(min),max:Math.round(max)};
}
function demoImage(w,h){
 w=w||320;h=h||240;
 var data=new Uint8ClampedArray(w*h*4);
 for(var y=0;y<h;y++)for(var x=0;x<w;x++){
  var i=(y*w+x)*4;
  var r=Math.round(x/w*200+30),g=Math.round(y/h*180+40),b=160;
  var dx=x-w*0.68,dy=y-h*0.38;
  if(dx*dx+dy*dy<55*55){r=240;g=190;b=60}                       // sun disc
  if(y>h*0.72){r=40;g=120;b=70}                                  // ground
  if(x>w*0.12&&x<w*0.34&&y>h*0.42&&y<h*0.72){r=200;g=70;b=60}   // house block
  if(Math.abs(x-y*1.2)<7){r=250;g=250;b=250}                      // diagonal line
  data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255;
 }
 return{data:data,width:w,height:h};
}
/* ---- UI ---- */
var FILTERS=[
 {id:"none",name:"Original"},{id:"grayscale",name:"Grayscale"},{id:"invert",name:"Invert"},
 {id:"edge",name:"Edge detection (Sobel)"},{id:"threshold",name:"Threshold"},
 {id:"blur",name:"Box blur"},{id:"bc",name:"Brightness / Contrast"}];
var settings={filter:"grayscale",threshold:128,brightness:0,contrast:0,blurR:2};
try{var saved=JSON.parse(localStorage.getItem(KEY));if(saved)settings=Object.assign(settings,saved)}catch(e){}
var source=null;
function saveSettings(){localStorage.setItem(KEY,JSON.stringify(settings))}
function drawTo(canvas,img){
 canvas.width=img.width;canvas.height=img.height;
 var ctx=null;try{ctx=canvas.getContext&&canvas.getContext("2d")}catch(e){}
 if(!ctx||!window.ImageData)return false;
 ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data),img.width,img.height),0,0);
 return true;
}
function process(){
 if(!source)return null;
 var out;
 switch(settings.filter){
  case"grayscale":out=applyGrayscale(source);break;
  case"invert":out=applyInvert(source);break;
  case"edge":out=applyEdge(source);break;
  case"threshold":out=applyThreshold(source,settings.threshold);break;
  case"blur":out=applyBlur(source,settings.blurR);break;
  case"bc":out=applyBrightnessContrast(source,settings.brightness,settings.contrast);break;
  default:out=cloneImg(source);
 }
 return out;
}
function render(){
 $("filterBtns").innerHTML=FILTERS.map(function(f){
  return '<button data-filter="'+f.id+'" class="'+(f.id===settings.filter?"on":"alt")+'">'+f.name+"</button>";
 }).join("");
 Array.prototype.forEach.call(document.querySelectorAll("[data-filter]"),function(b){
  b.onclick=function(){settings.filter=b.getAttribute("data-filter");saveSettings();render()};
 });
 $("threshold").value=settings.threshold;$("thVal").textContent=settings.threshold;
 $("brightness").value=settings.brightness;$("brVal").textContent=settings.brightness;
 $("contrast").value=settings.contrast;$("ctVal").textContent=settings.contrast;
 $("blurR").value=settings.blurR;$("blVal").textContent=settings.blurR;
 if(!source){$("hist").innerHTML="";return}
 drawTo($("srcCanvas"),source);
 var out=process();
 drawTo($("dstCanvas"),out);
 var bins=histogram(out),maxBin=Math.max.apply(null,bins.concat([1]));
 $("hist").innerHTML=bins.map(function(v){
  var hgt=v?Math.max(2,Math.log(1+v)/Math.log(1+maxBin)*100):1;
  return '<i style="height:'+hgt+'%" title="'+v+'"></i>';
 }).join("");
 var s=imageStats(out);
 $("stats").innerHTML="<p>Size: "+s.width+"×"+s.height+" ("+s.pixels.toLocaleString()+" pixels)<br>"+
 "Mean intensity: "+s.mean+" · Std dev: "+s.std+"<br>Min: "+s.min+" · Max: "+s.max+"<br>"+
 "Active filter: "+settings.filter+"</p>";
}
function bindRange(id,key){
 $(id).addEventListener("input",function(){settings[key]=parseInt($(id).value,10);saveSettings();render()});
}
bindRange("threshold","threshold");bindRange("brightness","brightness");
bindRange("contrast","contrast");bindRange("blurR","blurR");
$("demoBtn").onclick=function(){source=demoImage();$("err").textContent="";$("status").textContent="Generated demo image loaded (synthetic shapes).";render()};
$("file").addEventListener("change",function(){
 var file=$("file").files&&$("file").files[0];
 if(!file)return;
 if(!/^image\//.test(file.type)){$("err").textContent="That file is not an image. Choose a PNG or JPG.";return}
 if(file.size>8*1024*1024){$("err").textContent="Image is larger than ~8 MB. Choose a smaller file.";return}
 $("err").textContent="";
 var reader=new FileReader();
 reader.onload=function(){
  var img=new Image();
  img.onload=function(){
   var scale=Math.min(1,640/Math.max(img.width,img.height));
   var w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale));
   var c=document.createElement("canvas");c.width=w;c.height=h;
   var ctx=c.getContext&&c.getContext("2d");
   if(!ctx){$("err").textContent="Canvas is unavailable in this browser.";return}
   ctx.drawImage(img,0,0,w,h);
   var id=ctx.getImageData(0,0,w,h);
   source={data:id.data,width:w,height:h};
   $("status").textContent="Loaded "+file.name+" ("+w+"×"+h+"), processed locally.";
   render();
  };
  img.onerror=function(){$("err").textContent="Could not decode that image file."};
  img.src=reader.result;
 };
 reader.readAsDataURL(file);
});
$("downloadBtn").onclick=function(){
 var c=$("dstCanvas");
 if(!source){$("status").textContent="Load an image first.";return}
 if(c.toBlob){c.toBlob(function(blob){
  if(blob&&window.URL&&URL.createObjectURL){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="processed.png";a.click()}
 })}else $("status").textContent="PNG download is unavailable in this browser.";
};
source=demoImage();
render();
window.__tousi099={applyGrayscale:applyGrayscale,applyInvert:applyInvert,applyThreshold:applyThreshold,
 applyBlur:applyBlur,applyEdge:applyEdge,applyBrightnessContrast:applyBrightnessContrast,
 histogram:histogram,imageStats:imageStats,demoImage:demoImage,process:process};
