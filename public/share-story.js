// Public-safe Story data: never incorporates private wish text or audio.
export function countdownParts(openAt, now) {
  const seconds=Math.max(0,Math.ceil((openAt-now)/1000));
  return {seconds,values:[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]};
}
export const storyThemes=Object.freeze({
  midnight:{label:'Алтан шөнө',background:['#071b2a','#123844','#05141d'],gold:'#f4d6a1',text:'#fff4df',shade:'#0b2430'},
  snow:{label:'Цасан аялгуу',background:['#eaf4f7','#c1d8e2','#f5fbff'],gold:'#8a5d2c',text:'#143844',shade:'#dbe9ef'},
  evergreen:{label:'Маргад хүсэл',background:['#071f1a','#174539','#071c17'],gold:'#e8ca88',text:'#f3f0db',shade:'#0b2921'}
});
export function storyCopy(wish,isOpen) {
 return {
  headline:wish?'Миний хүсэл гацуурт аслаа':'Хүслээ гацуурт өлгөөрэй',
  caption:wish?wish.name:'Хүн бүрийн хүсэл нэгэн гэрэл',
  status:isOpen?'ХҮСЭЛ НЭЭГДЛЭЭ':'ХҮСЭЛ ЗАДРАХ МӨЧ',
  callout:wish?'Миний хажууд хүслээ өлгөөрэй':'Бүгдэд нээлттэй · Үнэгүй'
 };
}
