const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Router: mỗi mục là một "trang", không dồn hết lên trang đầu ---------- */
const views = $$('.view');
const navLinks = $$('.nav a');
function show() {
  const id = location.hash.slice(1) || 'home';
  const view = $('#' + CSS.escape(id));
  if (!view || !view.classList.contains('view')) return void (location.hash = 'home');
  views.forEach(v => (v.hidden = v !== view));
  navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
  document.title = (id === 'home' ? '' : view.dataset.title + ' · ') + 'DeepCheck ULIS — Kiểm trước, tin sau';
  scrollTo({ top: 0, behavior: 'instant' });
  closeMenu();
  observeReveals(view);
  if (id === 'home') runHud();
}
addEventListener('hashchange', show);

/* ---------- Menu mobile ---------- */
const menuBtn = $('.menu-btn'), nav = $('#nav');
function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});

/* ---------- Hiện dần khi cuộn + đếm số ---------- */
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(countUp);
    io.unobserve(e.target);
  });
}, { threshold: 0.15 });
function observeReveals(root) {
  $$('.reveal', root).forEach((el, i) => {
    el.style.setProperty('--d', (i % 6) * 0.07 + 's');
    if (!el.classList.contains('in')) io.observe(el);
  });
}
function countUp(el) {
  const end = +el.dataset.count;
  if (reduce) return void (el.textContent = end);
  const t0 = performance.now(), dur = 1600;
  const tick = t => {
    const p = Math.min((t - t0) / dur, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- HUD của máy quét ở hero ---------- */
let hudTimer;
function runHud() {
  const b = $('[data-hud]');
  clearInterval(hudTimer);
  let v = 0;
  hudTimer = setInterval(() => {
    v = Math.min(v + Math.ceil(Math.random() * 7), 97);
    b.textContent = v;
    if (v >= 97) clearInterval(hudTimer);
  }, 90);
}

/* ---------- Đèn theo chuột + thẻ nghiêng ---------- */
if (!reduce && matchMedia('(pointer:fine)').matches) {
  addEventListener('pointermove', e => {
    document.body.style.setProperty('--mx', e.clientX + 'px');
    document.body.style.setProperty('--my', e.clientY + 'px');
  });
  $$('.tilt').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--tx', x * 100 + '%');
      card.style.setProperty('--ty', y * 100 + '%');
      card.style.transform = `perspective(800px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 8}deg)`;
    });
    card.addEventListener('pointerleave', () => (card.style.transform = ''));
  });
}

/* ---------- Video YouTube: chỉ tải khi bấm ---------- */
$$('.yt').forEach(btn => btn.addEventListener('click', () => {
  btn.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${btn.dataset.id}?autoplay=1&rel=0" title="${btn.getAttribute('aria-label')}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
}, { once: true }));

/* ---------- Thử thách: Thật hay giả ---------- */
const W = 'https://upload.wikimedia.org/wikipedia/commons/';
const rounds = [
  { src: W + '9/98/Pope_Francis_in_puffy_winter_jacket.jpg', fake: true, why: 'Ảnh tạo bằng Midjourney năm 2023. Để ý bàn tay bị méo và chi tiết dây chuyền, kính không tự nhiên.' },
  { src: W + 'thumb/f/ff/Students_using_a_computer_laptop_01.jpg/1280px-Students_using_a_computer_laptop_01.jpg', fake: false, why: 'Ảnh chụp thật: chi tiết bàn tay, bàn phím, ánh sáng đều nhất quán.' },
  { src: W + '7/7a/AI-generated_deepfake_hoax_image_of_the_Hollywood_sign_during_the_2025_California_wildfires.jpg', fake: true, why: 'Ảnh AI lan truyền trong vụ cháy rừng 2025. Thực tế biển Hollywood không hề bị cháy.' },
  { src: W + 'thumb/9/97/EU_cyber_security_conference_2017_-_Rain_Ottis.jpg/1280px-EU_cyber_security_conference_2017_-_Rain_Ottis.jpg', fake: false, why: 'Ảnh chụp thật tại hội nghị an ninh mạng EU 2017.' },
  { src: W + 'a/a5/GAN_deepfake_white_girl.jpg', fake: true, why: 'Khuôn mặt do mạng GAN tạo ra. Nền nhoè bất thường, tóc và tai không rõ ràng.' },
];
const rf = $('[data-rf]');
if (rf) {
  let i = 0, score = 0;
  const img = $('[data-rf-img]'), count = $('[data-rf-count]'), result = $('[data-rf-result]'), next = $('[data-rf-next]'), btns = $$('[data-guess]', rf);
  const load = () => {
    $('.rf-img').classList.add('swap');
    setTimeout(() => {
      img.src = rounds[i].src;
      img.onload = () => $('.rf-img').classList.remove('swap');
    }, 250);
    count.textContent = `Ảnh ${i + 1}/${rounds.length}`;
    result.textContent = '';
    next.hidden = true;
    btns.forEach(b => (b.disabled = false));
  };
  btns.forEach(b => b.addEventListener('click', () => {
    const r = rounds[i], ok = (b.dataset.guess === 'fake') === r.fake;
    if (ok) score++;
    result.innerHTML = `<b class="${ok ? 'ok' : 'no'}">${ok ? 'Chính xác!' : 'Chưa đúng!'}</b> Đây là ảnh ${r.fake ? '<b class="no">do AI tạo</b>' : '<b class="ok">thật</b>'}. ${r.why}`;
    btns.forEach(x => (x.disabled = true));
    next.hidden = false;
    next.textContent = i < rounds.length - 1 ? 'Ảnh tiếp →' : `Bạn đúng ${score}/${rounds.length} · Chơi lại ↺`;
  }));
  next.addEventListener('click', () => {
    if (i < rounds.length - 1) i++; else { i = 0; score = 0; }
    load();
  });
  load();
}

/* ---------- Trắc nghiệm ---------- */
const questions = [
  ['Người thân gọi video báo tai nạn, cần chuyển tiền gấp. Việc đầu tiên nên làm?', ['Chuyển ngay vì quá khẩn cấp', 'Cúp máy, gọi lại bằng số điện thoại thật đã lưu', 'Hỏi số tài khoản để chuyển'], 1, 'Nguyên tắc "Dừng lại – Tách kênh – Xác minh".'],
  ['Dấu hiệu nào KHÔNG phải dấu hiệu deepfake?', ['Khẩu hình không khớp lời nói', 'Ít chớp mắt, viền mặt nhoè', 'Hình ảnh rõ nét, gọi lại số thật vẫn đúng người'], 2, 'Gọi lại bằng số thật và vẫn đúng người là cách xác minh an toàn.'],
  ['"Công an" gọi video yêu cầu cung cấp mã OTP để điều tra. Bạn nên?', ['Đọc OTP để hợp tác', 'Từ chối, cơ quan chức năng không làm việc qua video call và không hỏi OTP', 'Gửi ảnh CCCD trước'], 1, 'Không bao giờ chia sẻ OTP với bất kỳ ai.'],
  ['Khi nghi bị lừa, cần lưu giữ những gì?', ['Ảnh chụp tin nhắn, ghi âm, số điện thoại, số tài khoản, thời gian', 'Không cần lưu gì, chỉ cần chặn số', 'Xoá hết để quên đi'], 0, 'Bằng chứng giúp ngân hàng và công an xử lý nhanh hơn.'],
  ['Cách giảm nguy cơ bị làm deepfake chính mình?', ['Đăng thật nhiều video nói chuyện công khai', 'Hạn chế công khai ảnh, video, giọng nói; để chế độ riêng tư', 'Dùng cùng một mật khẩu cho mọi tài khoản'], 1, 'Ảnh và giọng nói công khai là "nguyên liệu" cho deepfake.'],
];
const quiz = $('[data-quiz]');
if (quiz) {
  $('[data-quiz-body]').innerHTML = questions.map(([q, opts, , why], n) => `
    <fieldset class="q" data-q="${n}">
      <legend>${n + 1}. ${q}</legend>
      ${opts.map((o, k) => `<label><input type="radio" name="q${n}" value="${k}" required> <span>${o}</span></label>`).join('')}
      <p class="why">💡 ${why}</p>
    </fieldset>`).join('');
  quiz.addEventListener('submit', e => {
    e.preventDefault();
    let s = 0;
    questions.forEach(([, , ans], n) => {
      const fs = $(`[data-q="${n}"]`, quiz), ok = +new FormData(quiz).get('q' + n) === ans;
      fs.classList.toggle('right', ok); fs.classList.toggle('wrong', !ok);
      s += ok;
    });
    const msg = s === 5 ? 'Xuất sắc! Bạn có "kháng thể số" rất tốt.' : s >= 3 ? 'Khá tốt! Xem lại phần giải thích nhé.' : 'Cần ôn thêm. Ghé mục Kiến thức nhé!';
    $('[data-quiz-score]').textContent = `Bạn đúng ${s}/5. ${msg}`;
  });
}

/* ---------- Biểu mẫu: mở ứng dụng email với nội dung soạn sẵn ---------- */
// shortcut: trang tĩnh không có máy chủ nên gửi qua mailto; muốn lưu tự động thì nối Google Form/Formspree.
$$('form[data-mail]').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  const body = [...new FormData(f)].map(([k, v]) => `${k}: ${v}`).join('\n');
  location.href = `mailto:daohanhlinh@gmail.com?subject=${encodeURIComponent('[DeepCheck] ' + f.dataset.mail)}&body=${encodeURIComponent(body)}`;
  toast('Đang mở email để gửi. Cảm ơn bạn!');
  f.reset();
}));
function toast(t) {
  const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: t, role: 'status' });
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 600); }, 3200);
}

show();
