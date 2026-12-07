/* Data psikotes: tes kemampuan kognitif, tes kepribadian gaya DISC, stimulus Wartegg.
   Semua butir disusun untuk latihan, bukan alat tes psikologi resmi. */
(() => {
const F = window.FIG;
const Z = [[1,0],[2,0],[0,1],[1,1],[1,2]];
const P = [[0,0],[1,0],[0,1],[1,1],[0,2]];
const T = [[0,0],[1,0],[2,0],[1,1],[1,2]];

window.KOG_BANK = [
// Verbal
{id:'kog01',k:'Verbal',t:'Sinonim',q:'KENDALA = …',o:['Hambatan','Kendaraan','Kekuatan','Keadaan','Kendali'],a:0,e:'Kendala berarti halangan atau hambatan.'},
{id:'kog02',k:'Verbal',t:'Sinonim',q:'AMBIGU = …',o:['Bermakna ganda','Berambisi','Tidak jelas asalnya','Bertentangan','Berlebihan'],a:0,e:'Ambigu berarti bermakna lebih dari satu sehingga menimbulkan keraguan.'},
{id:'kog03',k:'Verbal',t:'Antonim',q:'KONVERGEN >< …',o:['Menyatu','Divergen','Konvensional','Konstan','Konkret'],a:1,e:'Konvergen berarti menuju satu titik; lawannya divergen, menyebar dari satu titik.'},
{id:'kog04',k:'Verbal',t:'Antonim',q:'PROLOG >< …',o:['Dialog','Monolog','Epilog','Katalog','Analog'],a:2,e:'Prolog adalah bagian pembuka; epilog adalah bagian penutup.'},
{id:'kog05',k:'Verbal',t:'Analogi',q:'BUKU : PERPUSTAKAAN = LUKISAN : …',o:['Pelukis','Kanvas','Galeri','Kuas','Bingkai'],a:2,e:'Buku disimpan dan dipamerkan di perpustakaan; lukisan dipamerkan di galeri.'},
{id:'kog06',k:'Verbal',t:'Analogi',q:'BENIH : POHON = …',o:['Telur : Ayam','Air : Es','Kayu : Meja','Tepung : Roti','Daun : Ranting'],a:0,e:'Benih tumbuh menjadi pohon melalui proses alami; telur menetas menjadi ayam. Kayu menjadi meja dan tepung menjadi roti melalui pengolahan manusia.'},
{id:'kog07',k:'Verbal',t:'Klasifikasi',q:'Manakah kata yang tidak sekelompok?',o:['Merkurius','Venus','Bulan','Mars','Jupiter'],a:2,e:'Bulan adalah satelit, sedangkan yang lain adalah planet.'},
{id:'kog08',k:'Verbal',t:'Makna kata',q:'Pengetahuan yang EMPIRIS adalah pengetahuan yang…',o:['Berdasarkan pengalaman dan pengamatan','Berdasarkan khayalan','Berdasarkan wahyu','Bersifat sementara','Diwariskan turun-temurun'],a:0,e:'Empiris berarti berdasarkan pengalaman, terutama hasil penemuan, percobaan, dan pengamatan.'},
// Numerik
{id:'kog09',k:'Numerik',t:'Deret',q:'12, 15, 21, 30, 42, …',o:['54','55','57','60','63'],a:2,e:'Selisihnya +3, +6, +9, +12, lalu +15: 42 + 15 = 57.'},
{id:'kog10',k:'Numerik',t:'Deret',q:'81, 27, 9, 3, …',o:['0','1','1,5','2','6'],a:1,e:'Setiap suku dibagi 3: 3 ÷ 3 = 1.'},
{id:'kog11',k:'Numerik',t:'Deret',q:'1, 1, 2, 6, 24, …',o:['48','72','96','120','144'],a:3,e:'Dikalikan 1, 2, 3, 4, lalu 5: 24 × 5 = 120.'},
{id:'kog12',k:'Numerik',t:'Berhitung',q:'15% dari 2.400 adalah…',o:['240','300','320','360','400'],a:3,e:'10% = 240 dan 5% = 120, jadi 15% = 360.'},
{id:'kog13',k:'Numerik',t:'Soal cerita',q:'Seorang karyawan bekerja 8 jam sehari selama 5 hari dengan upah Rp25.000 per jam. Ia juga lembur 4 jam pada hari Sabtu dengan upah 1,5 kali upah normal. Total upahnya seminggu adalah…',o:['Rp1.000.000','Rp1.100.000','Rp1.150.000','Rp1.200.000','Rp1.250.000'],a:2,e:'40 jam × 25.000 = 1.000.000; lembur 4 × 37.500 = 150.000; total Rp1.150.000.'},
{id:'kog14',k:'Numerik',t:'Perbandingan',q:'Tiga mesin dapat menyelesaikan suatu pesanan dalam 12 jam. Jika digunakan empat mesin yang sama, pesanan selesai dalam…',o:['8 jam','9 jam','10 jam','15 jam','16 jam'],a:1,e:'Perbandingan berbalik nilai: 3 × 12 = 4 × t, jadi t = 9 jam.'},
{id:'kog15',k:'Numerik',t:'Aljabar',q:'Jika 2x + 5 = 21, maka 3x − 4 = …',o:['16','18','20','22','24'],a:2,e:'2x = 16, x = 8, sehingga 3 × 8 − 4 = 20.'},
{id:'kog16',k:'Numerik',t:'Skala',q:'Jarak dua kota pada peta 4 cm. Skala peta 1 : 250.000. Jarak sebenarnya adalah…',o:['1 km','2,5 km','10 km','25 km','100 km'],a:2,e:'4 × 250.000 = 1.000.000 cm = 10 km.'},
// Logika
{id:'kog17',k:'Logika',t:'Silogisme',q:'Semua ahli kimia bekerja dengan teliti.\nRudi bekerja dengan teliti.\nKesimpulan yang tepat adalah…',o:['Rudi adalah ahli kimia','Rudi bukan ahli kimia','Belum tentu Rudi ahli kimia','Semua orang teliti adalah ahli kimia','Rudi sebaiknya menjadi ahli kimia'],a:2,e:'Premis tidak menyatakan semua orang teliti adalah ahli kimia, jadi Rudi belum tentu ahli kimia.'},
{id:'kog18',k:'Logika',t:'Implikasi',q:'Jika lampu menyala, berarti ada aliran listrik.\nLampu tidak menyala.\nKesimpulan yang tepat adalah…',o:['Tidak ada aliran listrik','Ada aliran listrik','Belum tentu tidak ada aliran listrik','Lampu rusak','Listrik padam'],a:2,e:'Mengingkari bagian "jika" tidak menghasilkan kesimpulan pasti. Lampu bisa tidak menyala karena rusak meskipun ada listrik.'},
{id:'kog19',k:'Logika',t:'Urutan',q:'A lebih tinggi daripada B. C lebih pendek daripada B. D lebih tinggi daripada A. Siapa yang paling tinggi?',o:['A','B','C','D','Tidak dapat ditentukan'],a:3,e:'Urutannya D > A > B > C, jadi D paling tinggi.'},
{id:'kog20',k:'Logika',t:'Sandi',q:'Jika KUDA ditulis LVEB, maka SAPI ditulis…',o:['TBQJ','RZOH','TBQH','SBQJ','TCRJ'],a:0,e:'Setiap huruf digeser satu ke depan: S→T, A→B, P→Q, I→J.'},
{id:'kog21',k:'Logika',t:'Urutan',q:'Lima buku ditumpuk. Buku Matematika di atas buku Fisika. Buku Kimia di bawah buku Biologi. Buku Fisika di atas buku Biologi. Buku Sejarah paling bawah. Buku apakah yang berada di urutan ketiga dari atas?',o:['Matematika','Fisika','Biologi','Kimia','Sejarah'],a:2,e:'Urutan dari atas: Matematika, Fisika, Biologi, Kimia, Sejarah.'},
{id:'kog22',k:'Logika',t:'Penalaran ruang',q:'Berapakah sudut terkecil yang dibentuk jarum jam dan jarum menit pada pukul 04.00?',o:['90°','100°','120°','135°','150°'],a:2,e:'Setiap angka jam berjarak 30°. Pada pukul 04.00 jarum jam di angka 4 dan jarum menit di angka 12: 4 × 30° = 120°.'},
{id:'kog23',k:'Logika',t:'Penalaran waktu',q:'Jika hari ini hari Rabu, maka 100 hari lagi adalah hari…',o:['Kamis','Jumat','Sabtu','Minggu','Senin'],a:1,e:'100 = 14 × 7 + 2, jadi 2 hari setelah Rabu adalah Jumat.'},
// Spasial / figural
{id:'kog24',k:'Spasial',t:'Rotasi',q:'Manakah gambar yang merupakan hasil memutar bentuk berikut (bukan mencerminkan)?',fig:F.cells(Z,0),o:[F.cells(Z,0,true),F.cells(Z,1),F.cells(Z,1,true),F.cells(Z,3,true),F.cells(Z,2,true)],fo:1,a:1,e:'Pilihan B adalah bentuk yang sama diputar 90° searah jarum jam. Pilihan lain adalah bayangan cermin yang diputar.'},
{id:'kog25',k:'Spasial',t:'Rotasi',q:'Manakah gambar yang merupakan hasil memutar bentuk berikut (bukan mencerminkan)?',fig:F.cells(P,0),o:[F.cells(P,1,true),F.cells(P,3,true),F.cells(P,2),F.cells(P,0,true),F.cells(P,2,true)],fo:1,a:2,e:'Pilihan C adalah bentuk yang sama diputar 180°. Pilihan lain adalah bayangan cermin yang diputar.'},
{id:'kog26',k:'Spasial',t:'Serial',q:'Gambar manakah yang melanjutkan pola berikut?',fig:F.seq([F.arrow(0),F.arrow(90),F.arrow(180),F.arrow(270),'?']),o:[F.arrow(90),F.arrow(45),F.arrow(0),F.arrow(180),F.arrow(315)],fo:1,a:2,e:'Panah berputar 90° searah jarum jam dan kembali menghadap ke atas.'},
{id:'kog27',k:'Spasial',t:'Serial',q:'Gambar manakah yang melanjutkan pola berikut?',fig:F.seq([F.dots(1),F.dots(3),F.dots(5),F.dots(7),'?']),o:[F.dots(8),F.dots(9),F.dots(10),F.dots(6),F.dots(11)],fo:1,a:1,e:'Jumlah titik bertambah dua: 1, 3, 5, 7, lalu 9.'},
{id:'kog28',k:'Spasial',t:'Cermin',q:'Manakah bayangan cermin (dicerminkan ke samping) dari bentuk berikut?',fig:F.cells(T.concat([[2,1]]),0),o:[F.cells(T.concat([[2,1]]),0),F.cells(T.concat([[2,1]]),0,true),F.cells(T.concat([[2,1]]),2),F.cells(T.concat([[2,1]]),1),F.cells(T.concat([[2,1]]),3,true)],fo:1,a:1,e:'Bayangan cermin samping membalik kiri dan kanan tanpa memutar gambar.'},
{id:'kog29',k:'Spasial',t:'Serial',q:'Gambar manakah yang melanjutkan pola berikut?',fig:F.seq([F.quad(0),F.quad(1),F.quad(2),F.quad(3),'?']),o:[F.quad(1),F.quad(2),F.quad(3),F.quad(0),F.poly(0)],fo:1,a:3,e:'Bagian hitam berputar searah jarum jam satu kuadran setiap langkah, lalu kembali ke kanan atas.'},
{id:'kog30',k:'Spasial',t:'Ketidaksamaan',q:'Empat gambar berikut adalah bentuk yang sama yang diputar, kecuali satu. Manakah yang berbeda?',o:[F.cells(T,0),F.cells(T,1),F.cells(T,2),F.cells(P,3),F.cells(T,3)],fo:1,a:3,e:'Pilihan D adalah bentuk yang berbeda; empat lainnya adalah bentuk T yang diputar.'}
];

/* Tes kepribadian gaya DISC: tiap kelompok berisi 4 pernyataan [D, I, S, C].
   Peserta memilih satu yang PALING sesuai (P) dan satu yang PALING TIDAK sesuai (K). */
window.DISC_GROUPS = [
['Tegas','Ramah','Sabar','Teliti'],
['Berani','Antusias','Tenang','Sistematis'],
['Kompetitif','Mudah bergaul','Setia','Hati-hati'],
['Langsung ke pokok persoalan','Ekspresif','Pendengar yang baik','Patuh pada aturan'],
['Ambisius','Optimis','Konsisten','Perfeksionis'],
['Mandiri','Persuasif','Suka membantu','Analitis'],
['Cepat mengambil keputusan','Senang tampil di depan','Penuh pertimbangan','Akurat'],
['Gigih','Ceria','Cinta damai','Terstruktur'],
['Suka tantangan','Inspiratif','Dapat diandalkan','Logis'],
['Berorientasi hasil','Spontan','Kooperatif','Cermat'],
['Berani mengambil risiko','Pandai bercerita','Stabil','Disiplin'],
['Keras kemauan','Hangat','Rendah hati','Objektif'],
['Pengambil inisiatif','Penuh semangat','Toleran','Taat prosedur'],
['Kuat pendirian','Menyenangkan','Menenangkan suasana','Memperhatikan detail'],
['Lugas','Mudah percaya pada orang lain','Mudah menyesuaikan diri','Kritis'],
['Suka memimpin','Populer','Tekun','Tertib'],
['Tangguh','Humoris','Loyal','Rapi'],
['Berani berdebat','Suka berteman','Lemah lembut','Berpikir mendalam'],
['Cepat memecahkan masalah','Komunikatif','Sabar menunggu','Berstandar tinggi'],
['Percaya diri','Riang','Penuh pengertian','Waspada'],
['Pantang menyerah','Mudah akrab','Menjaga keharmonisan','Berpikir sebelum bertindak'],
['Berorientasi target','Pandai memotivasi','Bekerja dengan tenang','Teratur'],
['Tidak suka basa-basi','Suka keramaian','Menghindari konflik','Menyukai kepastian'],
['Mengendalikan situasi','Pemberi semangat','Penolong','Pemikir']
];
window.DISC_INFO = {
D:{n:'Dominance',c:'Tegas dan berorientasi hasil',d:'Menyukai tantangan, cepat mengambil keputusan, dan nyaman memimpin. Perlu menjaga kesabaran dan kepekaan terhadap perasaan orang lain.'},
I:{n:'Influence',c:'Komunikatif dan antusias',d:'Mudah bergaul, pandai memotivasi, dan membawa energi positif dalam tim. Perlu menjaga ketelitian dan konsistensi menyelesaikan tugas.'},
S:{n:'Steadiness',c:'Stabil dan suportif',d:'Sabar, setia, dan pendengar yang baik; menjaga harmoni dalam tim. Perlu berlatih menghadapi perubahan mendadak dan menyampaikan pendapat.'},
C:{n:'Compliance',c:'Teliti dan analitis',d:'Mengutamakan akurasi, aturan, dan kualitas. Perlu menjaga fleksibilitas dan tidak terlalu lama dalam mengambil keputusan.'}
};

/* Stimulus Wartegg 8 kotak: digambar pada kanvas berukuran w×w */
window.WARTEGG = [
{n:'Titik',draw:(c,w)=>{c.beginPath();c.arc(w*.5,w*.5,w*.012,0,7);c.fill()}},
{n:'Garis gelombang',draw:(c,w)=>{c.beginPath();c.moveTo(w*.08,w*.12);c.quadraticCurveTo(w*.15,w*.04,w*.22,w*.12);c.quadraticCurveTo(w*.29,w*.2,w*.36,w*.12);c.stroke()}},
{n:'Tiga garis naik',draw:(c,w)=>{[[.12,.82,.74],[.2,.82,.64],[.28,.82,.52]].forEach(([x,y1,y2])=>{c.beginPath();c.moveTo(w*x,w*y1);c.lineTo(w*x,w*y2);c.stroke()})}},
{n:'Kotak hitam',draw:(c,w)=>{c.fillRect(w*.8,w*.08,w*.1,w*.1)}},
{n:'Dua garis miring',draw:(c,w)=>{c.beginPath();c.moveTo(w*.08,w*.92);c.lineTo(w*.22,w*.78);c.moveTo(w*.26,w*.92);c.lineTo(w*.36,w*.82);c.stroke()}},
{n:'Garis tegak dan mendatar',draw:(c,w)=>{c.beginPath();c.moveTo(w*.15,w*.25);c.lineTo(w*.4,w*.25);c.moveTo(w*.62,w*.12);c.lineTo(w*.62,w*.38);c.stroke()}},
{n:'Setengah lingkaran titik-titik',draw:(c,w)=>{for(let i=0;i<=10;i++){const a=Math.PI*(1+i/10);c.beginPath();c.arc(w*.72+Math.cos(a)*w*.12,w*.78+Math.sin(a)*w*.12,w*.008,0,7);c.fill()}}},
{n:'Lengkung besar',draw:(c,w)=>{c.beginPath();c.arc(w*.5,w*.4,w*.42,Math.PI*.15,Math.PI*.85);c.stroke()}}
];
})();
