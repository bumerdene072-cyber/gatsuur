# Шивнэсэн Хүсэл — 2027

3D гацуурт хүслээ бичиж эсвэл шивнэж, мөчирт тоглоом өлгөнө. Тоглоомын нэр, хүслийн эзнийг хайж, найзынхаа хажууд хүсэл нэмэх холбоос болон 1080 × 1920 PNG Story зураг хуваалцана.

## Асаах

Node.js 24 буюу түүнээс шинэ хувилбар дээр `npm start` ажиллуулаад [localhost:3000](http://localhost:3000)-ыг нээнэ. Three.js r128 болон OrbitControls репод багтсан тул эхлүүлэхэд npm сан эсвэл CDN татах шаардлагагүй. `npm test` нь SQLite, каталог, байрлал, хэтэвч, нээлтийн урсгалын шалгалтуудыг ажиллуулна.

## Байршуулах

| Тохиргоо | Утга |
| --- | --- |
| `PORT` | Анхдагч порт `3000` |
| `WISH_DATABASE` | Тогтвортой диск дээрх SQLite файл. Анхдагч зам `data/wishes.sqlite` |
| `SECURE_COOKIE` | HTTPS ашиглахдаа `1` |
| `PUBLIC_HOST` | Reverse proxy хостыг сольдог бол нийтэд харагдах хостын нэр |

Серверийг HTTPS reverse proxy-ийн ард, тогтвортой диск бүхий нэг Node инстансаар ажиллуулна. SQLite WAL идэвхтэй. Өгөгдлийн санг нөөцлөхдөө SQLite-ийн backup боломж эсвэл WAL-ийг хамруулсан дискний snapshot ашиглана. Микрофон HTTPS эсвэл localhost дээр ажиллана. Дуу бичлэгийн зөвшөөрөлгүй хөтөч дээр бичгээр хүсэл үлдээж болно.

- Нээлт нь **2026-12-31 00:00, Улаанбаатар**. Серверийн цаг текст ба бичлэгийг хамгаална. Туршилтын товч зөвхөн жишээ хүсэл болон салютыг үзүүлнэ.
- 36 мөчрийн давхарга, 1,080 жишээ хүсэл, 1,142 каталогийн сонголт байна. Орчин нь instancing, зайнаас хамаарсан ойрын дэлгэрэнгүй дүрслэл, дэлгэцийн нягтралыг автоматаар бууруулах аргыг ашиглана.
- Бүх тоглоом үнэгүй. Төлбөрийн интерфэйс болон хуучин хэтэвчийн цэнэглэх, нууц хайрцгийн API идэвхгүй болсон.
- Нийтэд дэлгэхээс өмнө зорилтот төхөөрөмжүүд дээр гүйцэтгэл, iOS/Android дотоод хөтөч дээр микрофон, хуваалцах цэсийг шалгана. Нийтэд нээгдэх бичлэг, бичвэрт зориулсан контентын модерац болон нууцлалын нөхцөлийг үйлчилгээний эзэмшигч тогтооно.

Тоглоомуудыг 15 төрлийн эзлэхүүнтэй хэлбэрээр дүрсэлнэ. Нэг хэлбэрийн тоглоомууд GPU дээр бүлэг болж, ойрын тоглоомд хээ, металл гогцоо, тусгал тусдаа харагдана. Мөчрийн байрлал болон хүсэл хадгалах бүтэц хэвээр.

### Эх 3D загварууд

Утасны холын дүрслэлд хөнгөн GLB, ойрын тоглоомд дэлгэрэнгүй GLB ашиглана. Каталогийн нэрс 14 импортолсон тоглоомын модель болон өнгөний хувилбаруудтай холбогдоно.

Гацуурын шилмүүс, холтосны фото текстурыг [Poly Haven Pine Tree 01](https://polyhaven.com/a/pine_tree_01) эхээс авч, аппын 36 давхар мөчирт тааруулсан. Бөмбөлөг, дусал, од болон хонхны 9 загварыг [Innerscene Christmas baubles and ornaments set](https://www.innerscene.com/tools/library/3d-parts/christmas-baubles-and-ornaments-set-3cdd4517)-ээс салган, богино бүтэцтэй GLB болгосон. Хоёр эх нь CC0. Дэнлүү ба чихрийн таяг Mint-ийн загвараар үлдсэн.

Үндсэн гацуурт [Innerscene Mature Norway Spruce](https://www.innerscene.com/tools/library/3d-parts/mature-norway-spruce-tree-48c2566f) CC0 моделиос шилмүүс, мөчир, их биеийг авч, өмнөх 36 давхар мөчрийн гадаргуутай хослуулсан. Гар утасны хувилбарт их бие ба мөчрийг нэг меш болгож, текстурыг багасгасан. [Mint](https://mint.gg/free-3d-models/category/christmas)-оос алтан бөмбөлөг, модон цэрэг, чимэглэсэн од нэмсэн. Каталоги 14 суурь GLB хэрэглэнэ.

### Premium 2027 collection
108 original procedural 3D designs across six new catalog categories (36 silhouettes × three editions). The renderer creates solid, vertex-colored PBR meshes for full-detail preview and reduced-detail tree display. Each item maintains a unique server-validated ID; older wishes and seeded placements are unchanged. Models are generated locally without an external service or additional asset downloads.

### Free ready-made ornament models
29 CC0 models from [Mint Christmas decorations](https://mint.gg/free-3d-models/collection/christmas-decorations) are bundled as optimized GLB assets (up to approximately 2,300 triangles and 256px textures). Source URLs are in public/ready-catalog.js; all models can be freely selected and hung.

### Custom fir and illuminated topper
The user-provided PBR fir mesh is optimized to 20,000 triangles with 768px textures and loaded from `public/models/user-fir.glb` (the existing Norway spruce is retained as a fallback). A separate large faceted 3D champagne-gold star, illuminated edges, a warm light and softly pulsing halo sit above the tree. The home and Story cameras are framed to include the entire topper.

Story studio: the homepage and every wish offer a 1080×1920 PNG poster, three colour themes, native file sharing when supported, direct download and an invitation link. Private wish text/audio is never exported in the poster. The countdown uses the server clock, and the actual opening celebration waits for a server confirmation. Rehearsal only reveals sample wishes.
