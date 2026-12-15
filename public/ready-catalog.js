// CC0 models from Mint; the original source URLs are retained for provenance.
const designs = [
 ['blue-christmas-ornament','Хөх болор бөмбөлөг'],
 ['christmas-bell-pair','Хос алтан хонх'],
 ['christmas-cracker','Баярын чимэглэлийн бэлэг'],
 ['christmas-light-bulb','Шинэ жилийн гэрэл'],
 ['christmas-ornament-ball','Гоёлын бөмбөлөг'],
 ['christmas-stocking','Шинэ жилийн оймс'],
 ['christmas-stocking-candy-cane','Чихэртэй оймс'],
 ['christmas-tree-star-topper','Гацуурын оройн од'],
 ['christmas-village-house','Өвлийн тосгоны байшин'],
 ['christmas-wreath-bow','Туузтай гацуур цагираг'],
 ['frosted-pine-cone','Цантсан боргоцой'],
 ['glass-icicle-ornament','Шилэн мөсөн унжлага'],
 ['glass-pinecone-ornament','Шилэн боргоцой'],
 ['glitter-christmas-ornament','Саатай бөмбөлөг'],
 ['gold-christmas-ornament','Алтан бөмбөлөг'],
 ['gold-jingle-bell','Жингэнэх хонх'],
 ['gold-ribbon-bow','Алтан тууз'],
 ['heart-christmas-ornament','Зүрхэн чимэглэл'],
 ['red-christmas-bow','Улаан гоёлын тууз'],
 ['red-christmas-ornament-ball','Улаан шилэн бөмбөлөг'],
 ['red-ribbon-bow','Улаан тууз'],
 ['silver-christmas-ornament','Мөнгөн бөмбөлөг'],
 ['snowflake-ornament','Цасан хээтэй чимэглэл'],
 ['snowman-ornament','Цасан хүн'],
 ['star-christmas-ornament','Баярын од'],
 ['striped-christmas-ornament','Судалтай бөмбөлөг'],
 ['teardrop-christmas-ornament','Дусал хэлбэрийн чимэглэл'],
 ['tree-topper-angel','Сахиусан тэнгэр'],
 ['wooden-christmas-ornament','Модон сийлбэр']
];
export const readyCategory = 11;
export const readyItems = Object.freeze(designs.map(([slug,name],index)=>Object.freeze({
 id:'11-'+index,name:'Бэлэн · '+name,category:readyCategory,asset:'ready-'+slug,source:'https://mint.gg/free-3d-models/'+slug,license:'CC0-1.0',
 color:'#ffffff',signature:true,vip:false, motif:'✦',price:0
})));
