// 一楼建筑原图为唯一地点来源。80 mm 是布点草案，实物尺寸仍使用工具中的实量输入。
window.GUIDE_LOCATIONS=Object.fromEntries(window.GUIDE_PLAN.markers.map(m=>[m.id,{
  name:m.name,
  spatialHint:m.spatialHint||'',
  message:'识别到'+m.name+'，ID '+m.id+'。'+(m.spatialHint||'')
}]));
// Reserved IDs are printable/recognizable, but have no location, geometry or route.
for(let id=0;id<20;id++){
  if(!window.GUIDE_LOCATIONS[id]){
    window.GUIDE_LOCATIONS[id]={
      name:'预留标记 '+id,reserved:true,
      message:'识别到预留标记 ID '+id+'，尚未配置地点，不作为导航位置。'
    };
  }
}
