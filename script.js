const html = document.documentElement;
const kurangGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
const gulir = kurangGerak ? "auto" : "smooth";
html.classList.add("js");

/* ---------- Tema: papan tulis <-> papan putih (diingat browser) ---------- */
const tema = document.getElementById("tema");
function pasangTema(putih) {
  document.body.classList.toggle("papan-putih", putih);
  tema.innerHTML = putih ? '<i class="bi bi-moon-stars"></i>' : '<i class="bi bi-brightness-high"></i>';
  tema.setAttribute("aria-label", putih ? "Ganti ke papan tulis" : "Ganti ke papan putih");
  localStorage.setItem("tema", putih ? "putih" : "tulis");
}
pasangTema(localStorage.getItem("tema") === "putih");
tema.addEventListener("click", () => {
  const ganti = () => pasangTema(!document.body.classList.contains("papan-putih"));
  // crossfade seluruh halaman kalau browser mendukung View Transitions
  document.startViewTransition && !kurangGerak ? document.startViewTransition(ganti) : ganti();
});

/* ---------- Tabel periodik ---------- */
const tabel = document.getElementById("tabel");
const detail = document.getElementById("detail");
const tiles = [...tabel.querySelectorAll(".tile")];
const esc = (s = "") => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function pilih(tile, dariKlik) {
  tiles.forEach((t) => t.setAttribute("aria-pressed", t === tile));
  const d = tile.dataset;
  const sym = tile.querySelector(".sym").textContent;
  const no = tile.querySelector(".no").textContent;
  detail.innerHTML = `
    ${d.foto ? `<img src="${esc(d.foto)}" alt="Foto ${esc(d.nama)}" />` : `<div class="kosong">${sym}</div>`}
    <div class="head"><span class="sym">${sym}</span><span>${no === "★" ? "Walikelas" : "No. " + no}</span></div>
    <h3>${esc(d.nama)}</h3>
    ${d.peran ? `<p class="peran">${esc(d.peran)}</p>` : ""}
    ${d.quote ? `<q>${esc(d.quote)}</q>` : ""}
    <div class="info">
      ${d.lahir ? `<span><i class="bi bi-cake2"></i> ${esc(d.lahir)}</span>` : ""}
      ${d.ig ? `<a href="${esc(d.ig)}" target="_blank"><i class="bi bi-instagram"></i> Instagram</a>` : ""}
    </div>`;
  siapkanZoom(detail);
  detail.classList.remove("ganti");
  void detail.offsetWidth; // restart animasi
  detail.classList.add("ganti");
  // di HP panel detail ada di atas tabel: pastikan kelihatan
  if (dariKlik && detail.getBoundingClientRect().top < 64) detail.scrollIntoView({ behavior: gulir, block: "start" });
}

tabel.addEventListener("click", (e) => {
  const tile = e.target.closest(".tile");
  if (tile) pilih(tile, true);
});

// Panah keyboard untuk pindah antar unsur
tabel.addEventListener("keydown", (e) => {
  const i = tiles.indexOf(document.activeElement);
  if (i < 0) return;
  const kolom = getComputedStyle(tabel).gridTemplateColumns.split(" ").length;
  const langkah = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -kolom, ArrowDown: kolom }[e.key];
  const tujuan = tiles[i + langkah];
  if (!langkah || !tujuan) return;
  e.preventDefault();
  tujuan.focus();
  pilih(tujuan);
});

// Unsur acak: "roulette" singkat lalu berhenti di satu anggota
const acak = document.getElementById("acak");
acak.addEventListener("click", () => {
  acak.disabled = true;
  let putaran = kurangGerak ? 0 : 9;
  let sebelum;
  (function putar() {
    sebelum?.classList.remove("kedip");
    const t = tiles[1 + Math.floor(Math.random() * (tiles.length - 1))];
    if (putaran-- > 0) {
      t.classList.add("kedip");
      sebelum = t;
      setTimeout(putar, 70);
    } else {
      pilih(t, true);
      t.focus({ preventScroll: true });
      acak.disabled = false;
    }
  })();
});

/* ---------- Animasi muncul saat discroll (stagger 30ms) ---------- */
if (!kurangGerak && "IntersectionObserver" in window) {
  const target = document.querySelectorAll(
    "section > h2, .lead, .tabel .tile, .legenda, .acak, .detail, .kelas header, .reaksi li, .galeri-strip, .drive li, footer p"
  );
  target.forEach((el) => el.classList.add("reveal"));
  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((en) => en.isIntersecting)
        .forEach((en, i) => {
          const el = en.target;
          el.style.setProperty("--tunda", Math.min(i * 30, 480) + "ms");
          el.classList.add("muncul");
          // setelah selesai, lepas kelas supaya hover tidak ikut ter-delay
          el.addEventListener("transitionend", () => {
            el.classList.remove("reveal", "muncul");
            el.style.removeProperty("--tunda");
          }, { once: true });
          io.unobserve(el);
        });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  target.forEach((el) => io.observe(el));
}

/* ---------- Menu aktif sesuai bagian yang sedang dibaca ---------- */
const menu = document.querySelectorAll("nav ul a");
const spy = new IntersectionObserver(
  (entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    menu.forEach((a) => a.toggleAttribute("aria-current", a.hash === "#" + en.target.id));
  }),
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("section[id]").forEach((s) => spy.observe(s));

/* ---------- Navbar & tombol naik ---------- */
const nav = document.querySelector("nav");
const naik = document.querySelector(".naik");
function cekGulir() {
  nav.classList.toggle("tergulir", scrollY > 10);
  naik.classList.toggle("tampil", scrollY > 1500);
}
addEventListener("scroll", cekGulir, { passive: true });
cekGulir();

/* ---------- Galeri: tombol, drag pakai mouse, scrollbar disembunyikan ---------- */
const strip = document.getElementById("strip");
const [kiri, kanan] = document.querySelectorAll(".strip-nav button");
[kiri, kanan].forEach((b) =>
  b.addEventListener("click", () => strip.scrollBy({ left: b.dataset.arah * strip.clientWidth * 0.8, behavior: gulir }))
);
function cekUjung() {
  kiri.disabled = strip.scrollLeft <= 2;
  kanan.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
}
strip.addEventListener("scroll", cekUjung, { passive: true });
cekUjung();

let tarik = null;
let ditarik = false;
strip.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse" || e.button !== 0) return;
  tarik = { x: e.clientX, awal: strip.scrollLeft };
  ditarik = false;
});
addEventListener("pointermove", (e) => {
  if (!tarik) return;
  const dx = e.clientX - tarik.x;
  if (!ditarik && Math.abs(dx) > 6) {
    ditarik = true;
    strip.classList.add("ditarik");
  }
  if (ditarik) strip.scrollLeft = tarik.awal - dx;
});
addEventListener("pointerup", () => {
  tarik = null;
  strip.classList.remove("ditarik");
});
// selesai drag jangan dianggap klik (tidak membuka preview)
strip.addEventListener("click", (e) => {
  if (ditarik) {
    e.preventDefault();
    e.stopPropagation();
    ditarik = false;
  }
}, true);
strip.addEventListener("dragstart", (e) => e.preventDefault());

/* ---------- Lightbox: semua foto bisa diklik ---------- */
const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbCap = document.getElementById("lb-cap");
const lbHitung = document.getElementById("lb-hitung");
const lbUnduh = document.getElementById("lb-unduh");
let grup = [];
let posisi = 0;
let pembuka = null;

function keterangan(img) {
  const li = img.closest("li");
  if (li) {
    const eq = li.querySelector(".eq").cloneNode(true);
    const tgl = eq.querySelector("small");
    tgl?.remove();
    return eq.textContent.trim() + (tgl ? ` (${tgl.textContent})` : "");
  }
  const cap = img.closest("figure")?.querySelector("figcaption");
  if (cap) return cap.firstChild.textContent.trim();
  const judul = img.closest(".kelas, .detail")?.querySelector("h3");
  return judul ? judul.textContent.trim() : img.alt;
}

// gambar yang bukan di dalam link dibuat bisa difokus & dibuka pakai keyboard
function siapkanZoom(akar) {
  akar.querySelectorAll("img").forEach((img) => {
    if (img.closest("a")) return;
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Lihat foto: " + keterangan(img));
  });
}
document.querySelectorAll("[data-grup]").forEach(siapkanZoom);

function tampilkan(i) {
  posisi = (i + grup.length) % grup.length;
  const img = grup[posisi];
  const nama = img.closest("li, figure")?.querySelector("a[download]")?.getAttribute("download");
  lbImg.classList.add("memuat");
  lbImg.src = img.currentSrc || img.src;
  lbImg.alt = img.alt;
  lbCap.textContent = keterangan(img);
  lbHitung.textContent = grup.length > 1 ? `${posisi + 1} / ${grup.length}` : "";
  lbUnduh.href = lbImg.src;
  lbUnduh.setAttribute("download", nama || "");
}
lbImg.addEventListener("load", () => lbImg.classList.remove("memuat"));

function buka(img) {
  grup = [...img.closest("[data-grup]").querySelectorAll("img")];
  lb.classList.toggle("tunggal", grup.length < 2);
  pembuka = document.activeElement;
  tampilkan(grup.indexOf(img));
  lb.classList.remove("tutup");
  lb.showModal();
}

function tutup() {
  if (!lb.open || lb.classList.contains("tutup")) return;
  if (kurangGerak) return lb.close();
  lb.classList.add("tutup");
  lb.addEventListener("animationend", () => lb.close(), { once: true });
}
lb.addEventListener("close", () => {
  lb.classList.remove("tutup");
  pembuka?.focus({ preventScroll: true });
});

document.addEventListener("click", (e) => {
  const img = e.target.closest("[data-grup] img");
  if (!img) return;
  e.preventDefault(); // link foto prestasi tidak pindah tab
  buka(img);
});
document.addEventListener("keydown", (e) => {
  const img = e.target.closest?.("[data-grup] img[role=button]");
  if (img && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    buka(img);
  }
});

lb.querySelector(".lb-tutup").addEventListener("click", tutup);
lb.querySelectorAll(".lb-geser").forEach((b) => b.addEventListener("click", () => tampilkan(posisi + +b.dataset.arah)));
lb.addEventListener("cancel", (e) => {
  e.preventDefault(); // Escape: tutup dengan animasi
  tutup();
});
lb.addEventListener("click", (e) => {
  if (e.target === lb || e.target.tagName === "FIGURE") tutup(); // klik di luar foto
});
lb.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") tampilkan(posisi - 1);
  if (e.key === "ArrowRight") tampilkan(posisi + 1);
});

// geser kiri/kanan di HP
let sentuhX = null;
lb.addEventListener("pointerdown", (e) => (sentuhX = e.pointerType === "mouse" ? null : e.clientX));
lb.addEventListener("pointerup", (e) => {
  if (sentuhX === null || grup.length < 2) return;
  const dx = e.clientX - sentuhX;
  if (Math.abs(dx) > 50) tampilkan(posisi + (dx < 0 ? 1 : -1));
  sentuhX = null;
});
