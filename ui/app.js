'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 精致线性 SVG 图标库
const ICONS = {
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.6-4.9A8.5 8.5 0 1 1 21 12Z"/><path d="M8.5 11.5h7"/><path d="M8.5 15h4.5"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 9.5h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19v20H6.5a2.5 2.5 0 0 1 0-5H19"/><path d="M8.5 7h6.5M8.5 10.5h4.5"/></svg>',
  teacher: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M6 10.5v5.5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5"/><path d="M22 8v6"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>',
  paperclip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-8.49 8.49a6 6 0 0 1-8.49-8.49l8.5-8.49a4 4 0 0 1 5.65 5.66l-8.5 8.48a2 2 0 0 1-2.83-2.83l7.78-7.78"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
};

// 双主题：atelier（素白画廊浅色） / obsidian（黑曜石工坊深色）
const savedTheme = localStorage.getItem('zhiyu_theme');
let theme = (savedTheme === 'obsidian' || savedTheme === 'night') ? 'obsidian' : 'atelier';

function applyTheme(next) {
  theme = (next === 'obsidian' || next === 'night') ? 'obsidian' : 'atelier';
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('zhiyu_theme', theme);
  const toggle = $('themeToggle');
  if (toggle) {
    toggle.innerHTML = theme === 'obsidian' ? ICONS.sun : ICONS.moon;
    toggle.title = theme === 'obsidian' ? '切换为素白画廊（浅色）' : '切换为黑曜石工坊（深色）';
  }
}

$('settingsBtn').innerHTML = ICONS.settings;
$('icoDrop').innerHTML = ICONS.upload;
applyTheme(theme);

// 会话令牌与本机 RPC
const token = location.hash.slice(1) || sessionStorage.studio;
sessionStorage.studio = token;
history.replaceState(null, '', location.pathname);

async function api(action, data = {}) {
  const res = await fetch('/rpc/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Studio': token },
    body: JSON.stringify(data)
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || '连接中断，请重新打开知遇。');
  return result.value;
}

// 全局状态（保留 month 与 calendar 在顶层以便外部调用与验收）
let s, page = '教学对话', chat, book, month = new Date(), timer, epoch = 0, dragDepth = 0;
const drafts = new Map(), busy = new Set();

const draft = () => {
  if (!drafts.has(chat)) drafts.set(chat, { text: '', files: [] });
  return drafts.get(chat);
};
const avatar = () => '<img class="avatar" alt="林老师头像" src="' + esc(s.settings.avatar || 'teacher.svg') + '">';
const btn = (label, action, id = '', cls = '', icon = '') =>
  '<button type="button" class="' + cls + '" data-act="' + action + '" data-id="' + esc(id) + '">' + icon + esc(label) + '</button>';
const field = (label, id, value = '', type = 'text') =>
  '<label>' + label + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '"></label>';

const NAV_ITEMS = [
  ['教学对话', ICONS.chat],
  ['学习日历', ICONS.calendar],
  ['学习教材', ICONS.book],
  ['我的老师', ICONS.teacher]
];

function renderTopBar() {
  const counts = s ? { '学习教材': s.books.length || '', '学习日历': s.events.length || '' } : {};
  $('nav').innerHTML = NAV_ITEMS.map(([p, ico]) =>
    '<button type="button" class="nav-btn' + (page === p ? ' active' : '') + '" data-page="' + p + '">' +
      ico + '<span>' + p + '</span>' +
      (counts[p] ? '<span class="nav-count">' + counts[p] + '</span>' : '') +
    '</button>'
  ).join('');
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === page));

  if (s) {
    const online = s.settings.provider !== '本地演示';
    $('modelChip').innerHTML = '<span class="status-dot' + (online ? ' online' : '') + '"></span>' + esc(s.settings.provider);
  }
}

function notice(t) {
  $('notice').textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => $('notice').textContent = '', 5500);
}
function fail(e) { notice(e.message || '操作失败，请重试。'); }

function dialog(title, html, save) {
  $('dt').textContent = title;
  $('fields').innerHTML = html;
  $('form').querySelector('.primary').hidden = !save;
  $('form').onsubmit = async e => {
    e.preventDefault();
    if (!save) return;
    const b = $('form').querySelector('.primary');
    b.disabled = true;
    try {
      await save();
      $('dialog').close();
      await refresh();
    } catch (err) {
      fail(err);
    } finally {
      b.disabled = false;
    }
  };
  $('dialog').showModal();
}

$('cancel').onclick = () => $('dialog').close();
$('closeDialog').onclick = () => $('dialog').close();

function splitBookName(filename) {
  const clean = String(filename || '').replace(/\.md$/i, '');
  const parts = clean.split(' · ');
  return { title: parts[0] || clean, meta: parts.slice(1).join(' · ') };
}

function autoGrow(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 136) + 'px';
}

async function refresh() {
  s = await api('state');
  chat ||= s.chats[0].id;
  await draw();
}

async function draw() {
  const rev = ++epoch;
  renderTopBar();
  const subbar = $('subbar');
  subbar.classList.toggle('compact', page === '教学对话');
  $('title').textContent = page;
  $('subtitle').textContent = '个人学习室';
  $('tools').innerHTML = '';

  if (page === '教学对话') {
    const activeChat = s.chats.find(c => c.id === chat);
    $('subtitle').textContent = activeChat ? activeChat.title : '新的对话';
    $('title').textContent = activeChat ? '当前主题 · ' + activeChat.title : '教学对话';
    $('tools').innerHTML =
      btn('历史对话', 'history', '', '', ICONS.history) +
      btn('新对话', 'new', '', 'primary', ICONS.plus);

    const turns = await api('turns', { chat });
    if (rev !== epoch) return;

    const d = draft();
    const pending = turns.find(t => !t.answer);
    const isDemo = s.settings.provider === '本地演示';

    // 汇总本对话已附资料与生效记忆用于右侧边注
    const usedFiles = [...new Set(turns.flatMap(t => t.files))];
    const activeNotes = s.notes.filter(n => !n.topic || n.topic === chat).slice(0, 6);
    const nextEvent = s.events[0];

    const leftRailHtml =
      '<aside class="left-rail" aria-label="近期课程">' +
        '<div class="rail-head"><span>近期课程</span><span>' + s.chats.length + '</span></div>' +
        '<div class="rail-list">' +
          s.chats.slice(0, 14).map(c =>
            '<button type="button" class="rail-item' + (c.id === chat ? ' current' : '') + '" data-act="chat_pick" data-id="' + esc(c.id) + '" title="' + esc(c.title) + '">' +
              '<span class="rail-title">' + esc(c.title) + '</span>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<button type="button" class="rail-new" data-act="new">' + ICONS.plus + '开启新主题</button>' +
      '</aside>';

    const rightMarginHtml =
      '<aside class="margin-notes" aria-label="课程边注">' +
        '<div class="margin-card">' +
          '<h4><span>本课资料 · 边注</span><span>' + usedFiles.length + ' 份</span></h4>' +
          (usedFiles.length
            ? usedFiles.map(f => '<div class="margin-file">' + ICONS.file + '<span>' + esc(f) + '</span></div>').join('') +
              '<button type="button" class="margin-link" data-act="attach">＋ 继续补充资料</button>'
            : '<p class="margin-hint">上传 PDF、TXT 或 Markdown 笔记后，林老师会对照原文与页码为你精读。</p>' +
              '<button type="button" class="margin-link" data-act="attach">选择学习资料 ↗</button>') +
        '</div>' +
        '<div class="margin-card">' +
          '<h4><span>当前生效教法</span><span>' + activeNotes.length + ' 条</span></h4>' +
          (activeNotes.length
            ? '<div class="mem-chips">' + activeNotes.map(n => '<span class="mem-pill" title="' + esc(n.body) + '"><span class="mem-dot"></span>' + esc(n.body) + '</span>').join('') + '</div>'
            : '<p class="margin-hint">告诉林老师你偏好的讲解方式，相关教法会同步显示在这里。</p>') +
          (nextEvent ? '<div class="mem-chips" style="margin-top:8px"><span class="mem-pill"><span class="mem-dot"></span>下次计划 · ' + esc(nextEvent.time.replace('T', ' ')) + '</span></div>' : '') +
          '<button type="button" class="margin-link" data-act="go_teacher">管理记忆与人设 ↗</button>' +
        '</div>' +
      '</aside>';

    const welcome =
      '<div class="welcome">' +
        '<div class="welcome-ring">' + avatar() + '</div>' +
        '<span class="welcome-kicker">ATELIER STUDY · 私人学习室</span>' +
        '<strong>今天，想学点什么？</strong>' +
        '<p>我是林老师。带来一个好奇的问题，或是一份想读懂的笔记，我们从那里开始。</p>' +
        '<div class="bar">' +
          btn('选择学习资料', 'attach', '', 'primary', ICONS.upload) +
          (isDemo ? btn('连接在线模型', 'config', '', '', ICONS.spark) : '') +
        '</div>' +
        '<div class="starter-grid">' +
          '<button type="button" class="starter-card" data-act="attach">' +
            '<span class="starter-ico">' + ICONS.file + '</span>' +
            '<b>精读一份学习资料</b>' +
            '<span>拖入 PDF、TXT 或 Markdown，边读边练并精准引用页码</span>' +
          '</button>' +
          '<button type="button" class="starter-card" data-act="starter" data-id="我喜欢先看具体例子，再总结原理。">' +
            '<span class="starter-ico">' + ICONS.spark + '</span>' +
            '<b>定制老师讲解节奏</b>' +
            '<span>告诉林老师你更容易理解的讲法，即时写入生效教法</span>' +
          '</button>' +
          '<button type="button" class="starter-card" data-act="starter" data-id="查看最近的日历">' +
            '<span class="starter-ico">' + ICONS.calendar + '</span>' +
            '<b>查看或安排学习计划</b>' +
            '<span>在对话中直接写入学习日历，持续跟踪复习节奏</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    const threadHtml = turns.length
      ? '<div class="lesson-header">' +
          '<div class="lesson-kicker">STUDY SESSION · 共 ' + turns.length + ' 轮对谈</div>' +
          '<h2 class="lesson-title">' + esc(activeChat?.title || '教学对话') + '</h2>' +
        '</div>' +
        turns.map(t => {
          const filesHtml = t.files.length
            ? '<div class="user-files">' + t.files.map(f => '<span class="chip">' + ICONS.file + esc(f) + '</span>').join('') + '</div>'
            : '';
          let replyInner;
          if (t.answer) {
            const bookMeta = t.book ? splitBookName(t.book) : null;
            const bookCard = t.book
              ? '<div class="book-banner">' +
                  '<div class="book-thumb">' + ICONS.book + '</div>' +
                  '<div class="book-banner-meta"><small>本次对话归档讲义' + (bookMeta.meta ? ' · ' + esc(bookMeta.meta) : '') + '</small><strong>' + esc(bookMeta.title) + '</strong></div>' +
                  btn('打开教材 ↗', 'open', t.id, 'primary') +
                '</div>'
              : '';
            replyInner = t.html + bookCard;
          } else if (busy.has(chat)) {
            replyInner = '<div class="thinking"><span class="dots"><i></i><i></i><i></i></span><span>正在处理中…</span></div>';
          } else {
            replyInner =
              '<div class="err-card">' +
                '<p class="err">' + esc(t.error || '上次请求未完成。') + '</p>' +
                '<div class="bar">' +
                  btn('重试', 'retry', t.id, 'primary') +
                  btn('返回编辑', 'recover', t.id) +
                '</div>' +
              '</div>';
          }
          return (
            '<div class="turn-group">' +
              '<div class="user">' +
                '<div class="user-top"><span class="user-label">你的提问</span>' + filesHtml + '</div>' +
                '<div class="user-q">' + esc(t.question) + '</div>' +
              '</div>' +
              '<div class="by">' + avatar() + '<span>林老师</span><span class="by-tag">' + (t.book ? '讲义已归档' : '私人教师') + '</span></div>' +
              '<div class="reply md">' + replyInner + '</div>' +
            '</div>'
          );
        }).join('')
      : welcome;

    $('view').innerHTML =
      '<div class="gallery-chat">' +
        leftRailHtml +
        '<div class="chat-center">' +
          '<div class="scroll" id="scroll"><div class="thread">' + threadHtml + '</div></div>' +
          '<div class="compose">' +
            '<div class="composer">' +
              '<div id="attachments"></div>' +
              '<textarea id="msg" rows="2" aria-label="输入问题" placeholder="继续向林老师追问，或拖入 PDF / TXT / Markdown 笔记…"></textarea>' +
              '<div class="composer-bar">' +
                '<div class="composer-left">' +
                  btn('资料', 'attach', '', 'dock-pill', ICONS.paperclip) +
                  (turns.length ? btn('整理成教材', 'starter', '把刚才的内容整理成教材', 'dock-pill', ICONS.spark) : '') +
                '</div>' +
                '<div class="composer-right">' +
                  '<button type="button" class="accent-btn" id="send">' + ICONS.send + '发送</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<input id="pick" hidden multiple type="file" accept=".pdf,.txt,.md,.markdown">' +
          '</div>' +
        '</div>' +
        rightMarginHtml +
      '</div>';

    const msgEl = $('msg');
    msgEl.value = d.text;
    autoGrow(msgEl);
    msgEl.oninput = e => { d.text = e.target.value; autoGrow(msgEl); };
    msgEl.disabled = !!pending || busy.has(chat);
    $('send').disabled = msgEl.disabled;
    msgEl.onkeydown = e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        $('send').click();
      }
    };
    $('send').onclick = () => send().catch(fail);
    $('pick').onchange = e => upload([...e.target.files]);
    attachments();
    $('scroll').scrollTop = $('scroll').scrollHeight;
  } else if (page === '设置') {
    settings();
  } else if (page === '学习教材') {
    await library(rev);
  } else if (page === '学习日历') {
    calendar();
  } else {
    teacher();
  }
}

function attachments() {
  if (!$('attachments')) return;
  $('attachments').innerHTML = draft().files.map(f =>
    '<span class="chip' + (f.error ? ' chip-err' : '') + '">' +
      ICONS.file +
      '<span>' + esc(f.name) + ' · ' + esc(f.error || (f.id ? '已解析 ' + f.size + ' 字' : '解析中…')) + '</span>' +
      '<button type="button" class="chip-remove" data-act="remove" data-id="' + esc(f.local) + '" aria-label="移除">×</button>' +
    '</span>'
  ).join('');
}

function bytes(file) {
  return new Promise((ok, no) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result.split(',')[1]);
    reader.onerror = () => no(Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
}

async function upload(files) {
  if (busy.has(chat) || $('msg')?.disabled) {
    notice('请先完成或编辑上一条消息。');
    return;
  }
  const d = draft();
  for (const file of files) {
    const f = { name: file.name, local: crypto.randomUUID() };
    d.files.push(f);
    attachments();
    try {
      if (file.size > 12 * 1024 * 1024) throw Error('超过 12 MB');
      Object.assign(f, await api('attach', { name: file.name, data: await bytes(file) }));
    } catch (e) {
      f.error = e.message;
    }
    attachments();
  }
}

// 拖拽上传反馈浮层
document.addEventListener('dragenter', e => {
  if (page !== '教学对话') return;
  if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) {
    dragDepth++;
    $('dropzone').hidden = false;
  }
});
document.addEventListener('dragleave', () => {
  if (dragDepth > 0 && --dragDepth === 0) $('dropzone').hidden = true;
});
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
  e.preventDefault();
  dragDepth = 0;
  $('dropzone').hidden = true;
  if (page === '教学对话' && e.dataTransfer.files.length) upload([...e.dataTransfer.files]);
});

async function send(retry) {
  const cid = chat, d = draft();
  if (busy.has(cid)) return;
  if (!retry && d.files.some(f => !f.id)) throw Error('请等待附件解析，或移除出错的文件。');
  const q = d.text.trim() || (d.files.length ? '请结合这份资料讲解。' : '');
  if (!retry && !q) { $('msg').focus(); return; }

  busy.add(cid);
  const id = retry || d.request || crypto.randomUUID();
  d.request = id;
  if ($('send')) $('send').disabled = true;
  if ($('msg')) $('msg').disabled = true;
  const status = document.createElement('small');
  status.className = 'status-line';
  status.textContent = /教材|讲义/.test(q) ? '正在整理教材，请稍候…' : '林老师正在思考…';
  $('attachments')?.after(status);

  try {
    await api('send', { id, chat: cid, question: q, files: d.files.map(f => f.id) });
    drafts.delete(cid);
  } catch (e) {
    notice(e.message);
  } finally {
    busy.delete(cid);
    await refresh();
  }
}

function settings() {
  $('subtitle').textContent = '外观主题、模型连接与本地目录';
  $('view').innerHTML =
    '<div class="column">' +
      '<section class="card">' +
        '<h2>外观主题</h2>' +
        '<p class="muted">素白画廊与黑曜石工坊双模式无缝切换，顶栏右上角也可随时一键切换。</p>' +
        '<div class="theme-grid">' +
          '<button type="button" class="theme-card' + (theme === 'atelier' ? ' active' : '') + '" data-act="set_theme" data-id="atelier">' +
            '<div class="theme-preview atelier"><div class="tp-top"><div class="tp-pill"></div></div><div class="tp-body"><div class="tp-col"></div><div class="tp-mid"><div class="tp-l1"></div><div class="tp-l2"></div></div><div class="tp-col"></div></div></div>' +
            '<div class="theme-card-foot"><div><strong>素白画廊</strong><small>石膏留白 · 赤铜印记</small></div>' + (theme === 'atelier' ? '<span class="check-pill">当前</span>' : '') + '</div>' +
          '</button>' +
          '<button type="button" class="theme-card' + (theme === 'obsidian' ? ' active' : '') + '" data-act="set_theme" data-id="obsidian">' +
            '<div class="theme-preview obsidian"><div class="tp-top"><div class="tp-pill"></div></div><div class="tp-body"><div class="tp-col"></div><div class="tp-mid"><div class="tp-l1"></div><div class="tp-l2"></div></div><div class="tp-col"></div></div></div>' +
            '<div class="theme-card-foot"><div><strong>黑曜石工坊</strong><small>碳黑微光 · 香槟暗金</small></div>' + (theme === 'obsidian' ? '<span class="check-pill">当前</span>' : '') + '</div>' +
          '</button>' +
        '</div>' +
      '</section>' +
      '<section class="card">' +
        '<h2>模型连接</h2>' +
        '<p class="muted">使用自己的模型账户。API Key 由 Windows DPAPI 为当前系统用户加密保存。</p>' +
        '<label>模型厂商<select id="provider">' + Object.keys(s.profiles).map(x => '<option>' + x + '</option>').join('') + '</select></label>' +
        '<div id="modelFields"></div>' +
        '<div class="actions">' +
          btn('测试当前连接', 'test') +
          btn('保存设置', 'saveConfig', '', 'primary') +
        '</div>' +
        '<p id="result" class="result-bar" role="status"></p>' +
      '</section>' +
      '<section class="card">' +
        '<h2>本地资料</h2>' +
        '<p class="muted">整理完成的讲义以标准 UTF-8 Markdown 保存在以下本地目录。</p>' +
        '<div class="path-box"><code>' + esc(s.folder) + '</code>' + btn('复制路径', 'copy_folder', '', '', ICONS.copy) + '</div>' +
      '</section>' +
    '</div>';

  $('provider').value = s.settings.provider;
  function show() {
    const p = s.profiles[$('provider').value];
    $('modelFields').innerHTML = $('provider').value === '本地演示'
      ? '<p class="muted">本地演示支持离线体验上传笔记、引用原文、日历安排、教法调整和摘录教材。</p>'
      : field('模型名称', 'model', p.model) +
        field('API 地址', 'base', p.base) +
        field(p.saved ? 'API Key（已保存，留空沿用）' : 'API Key', 'key', '', 'password');
    $('result').textContent = '';
  }
  $('provider').onchange = show;
  show();
}

async function saveConfig() {
  await api('config', {
    provider: $('provider').value,
    model: $('model')?.value || '',
    base: $('base')?.value || '',
    key: $('key')?.value || ''
  });
  s = await api('state');
  renderTopBar();
}

async function library(rev) {
  $('subtitle').textContent = s.books.length ? '共 ' + s.books.length + ' 份归档讲义' : '尚未归档讲义';
  if (!s.books.length) {
    $('view').innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-ico">' + ICONS.book + '</div>' +
        '<h2>你的第一本学习教材</h2>' +
        '<p>聊完一个主题后，告诉林老师「把刚才的内容整理成教材」，讲义会自动归档到这里。</p>' +
        btn('去教学对话', 'chat', '', 'primary', ICONS.chat) +
      '</div>';
    return;
  }
  const selected = s.books.find(b => b.id === book) || s.books[0];
  book = selected.id;
  $('view').innerHTML =
    '<div class="lib">' +
      '<div class="list">' +
        '<div class="list-head"><span>教材目录</span><span>' + s.books.length + ' 份</span></div>' +
        s.books.map(b => {
          const info = splitBookName(b.book);
          return '<button type="button" class="book-item' + (b.id === book ? ' selected' : '') + '" data-act="open" data-id="' + esc(b.id) + '">' +
            '<span class="book-item-ico">' + ICONS.book + '</span>' +
            '<span class="book-item-text"><span class="book-item-title">' + esc(info.title) + '</span>' +
            '<span class="book-item-sub">' + esc(b.book) + '</span></span>' +
          '</button>';
        }).join('') +
      '</div>' +
      '<div class="reader">' +
        '<div class="reader-shell">' +
          '<div class="reader-bar">' +
            '<span class="by">' + avatar() + '<span>林老师整理</span><span class="by-tag">' + esc(selected.book) + '</span></span>' +
            btn('来源对话 ↗', 'source', selected.chat) +
          '</div>' +
          '<article class="paper md" id="reader">正在打开教材…</article>' +
        '</div>' +
      '</div>' +
    '</div>';
  try {
    const html = await api('read', { id: book });
    if (rev === epoch) $('reader').innerHTML = html;
  } catch {
    if (rev === epoch) $('reader').textContent = '无法读取教材，请检查本地文件。';
  }
}

function teacher() {
  $('subtitle').textContent = '人设、头像与可随时撤回的教学记忆';
  $('view').innerHTML =
    '<div class="column">' +
      '<section class="card">' +
        '<div class="teacher-hero-head">' +
          avatar() +
          '<div class="teacher-hero-info"><h2>林老师</h2><p>修改人设与教学习惯后，下一轮对话与教材整理会立即生效。</p></div>' +
          btn('更换头像', 'avatar', '', '', ICONS.upload) +
        '</div>' +
        '<input id="picture" type="file" accept="image/*" hidden>' +
        '<label>人设与教学习惯<textarea id="persona" rows="4">' + esc(s.settings.persona) + '</textarea></label>' +
        '<div class="actions">' + btn('保存人设', 'persona', '', 'primary') + '</div>' +
      '</section>' +
      '<section class="card">' +
        '<div class="card-head">' +
          '<div><h2>记忆与教法</h2><small>共 ' + s.notes.length + ' 条生效记录</small></div>' +
          btn('添加记录', 'note', '', 'primary', ICONS.plus) +
        '</div>' +
        (s.notes.map(n => {
          const topicTitle = n.topic ? s.chats.find(c => c.id === n.topic)?.title : '';
          return '<div class="row note-item">' +
            '<div class="note-body">' +
              '<div class="note-tags">' +
                '<span class="tag" data-kind="' + esc(n.kind) + '">' + esc(n.kind) + '</span>' +
                (topicTitle ? '<small>关联对话 · ' + esc(topicTitle) + '</small>' : '') +
              '</div>' +
              '<p class="note-text">' + esc(n.body) + '</p>' +
              (n.evidence ? '<div class="note-evidence">依据：' + esc(n.evidence) + '</div>' : '') +
            '</div>' +
            '<div class="bar">' +
              btn('编辑', 'note', n.id) +
              btn(n.kind === '教法调整' ? '撤回' : '删除', 'delete_note', n.id, 'danger-btn') +
            '</div>' +
          '</div>';
        }).join('') || '<p class="muted">告诉老师你更容易理解哪种讲法，相关反馈和试行教法会记在这里，可随时编辑或撤回。</p>') +
      '</section>' +
    '</div>';
  $('picture').onchange = e => crop(e.target.files[0]).catch(fail);
}

async function crop(file) {
  if (!file) return;
  const im = new Image();
  im.src = 'data:' + file.type + ';base64,' + await bytes(file);
  await im.decode();
  dialog(
    '裁切头像',
    '<canvas id="cv" width="160" height="160"></canvas>' +
    ['放大', '水平位置', '垂直位置'].map((n, i) => '<label>' + n + '<input id="r' + i + '" type="range" min="0" max="100" value="' + (i ? 50 : 0) + '"></label>').join(''),
    () => api('avatar', { data: $('cv').toDataURL('image/jpeg').split(',')[1] })
  );
  function paint() {
    const l = Math.min(im.width, im.height) / (1 + Number($('r0').value) / 50);
    $('cv').getContext('2d').drawImage(im, (im.width - l) * $('r1').value / 100, (im.height - l) * $('r2').value / 100, l, l, 0, 0, 160, 160);
  }
  paint();
  [0, 1, 2].forEach(i => $('r' + i).oninput = paint);
}

function note(id) {
  const n = s.notes.find(n => n.id === id) || { kind: '个人偏好', topic: chat };
  dialog(
    id ? '编辑学习记录' : '添加学习记录',
    '<label>类别<select id="kind">' + ['个人偏好', '话题进度', '教学观察', '教法调整'].map(k => '<option>' + k + '</option>').join('') + '</select></label>' +
    '<label>进度所属话题<select id="topic">' + s.chats.map(c => '<option value="' + esc(c.id) + '">' + esc(c.title) + '</option>').join('') + '</select></label>' +
    field('记录内容', 'nb', n.body) +
    field('依据或学员反馈', 'ne', n.evidence),
    () => api('note', { id, kind: $('kind').value, topic: $('topic').value, body: $('nb').value, evidence: $('ne').value })
  );
  $('kind').value = n.kind;
  $('topic').value = n.topic || chat;
}

const pad = x => String(x).padStart(2, '0');

function calendar() {
  const y = month.getFullYear(), m = month.getMonth();
  const prefix = y + '-' + pad(m + 1) + '-';
  const events = s.events.filter(e => e.time.startsWith(prefix));
  $('subtitle').textContent = y + ' 年 ' + (m + 1) + ' 月 · ' + events.length + ' 项安排';
  $('tools').innerHTML = btn('回到本月', 'today_month') + btn('新安排', 'event', '', 'primary', ICONS.plus);

  let cells = Array.from('一二三四五六日', c => '<b>' + c + '</b>').join('') +
    '<span></span>'.repeat((new Date(y, m, 1).getDay() + 6) % 7);
  const todayStr = new Date().toDateString();

  for (let i = 1; i <= new Date(y, m + 1, 0).getDate(); i++) {
    const date = prefix + pad(i);
    const ev = events.filter(e => e.time.startsWith(date));
    const cls = [
      new Date(y, m, i).toDateString() === todayStr ? 'today' : '',
      ev.length ? 'has-ev' : ''
    ].filter(Boolean).join(' ');
    cells += '<button type="button" data-act="day" data-id="' + date + '" class="' + cls + '" title="' + (ev.length ? ev.length + ' 项安排' : '点击新建安排') + '">' +
      '<span class="day-num">' + i + '</span>' +
      (ev.length ? '<small>• ' + ev.length + ' 项</small>' : '') +
    '</button>';
  }

  $('view').innerHTML =
    '<div class="cal-layout">' +
      '<section class="card">' +
        '<div class="cal-head">' +
          btn('‹ 上月', 'prev') +
          '<h2>' + y + ' 年 ' + (m + 1) + ' 月</h2>' +
          btn('下月 ›', 'next') +
        '</div>' +
        '<div class="cal">' + cells + '</div>' +
      '</section>' +
      '<section class="card events-card">' +
        '<div class="card-head"><h2>本月安排</h2><small>' + events.length + ' 项</small></div>' +
        (events.map(e => {
          const dPart = e.time.split('T')[0];
          const dayNum = dPart.slice(8, 10);
          const monNum = Number(dPart.slice(5, 7));
          return '<div class="row">' +
            '<div class="event-main">' +
              '<div class="event-date-box"><b>' + dayNum + '</b><span>' + monNum + '月</span></div>' +
              '<div class="event-info"><small>' + esc(e.time.replace('T', ' ')) + '</small><p>' + esc(e.title) + '</p></div>' +
            '</div>' +
            '<div class="bar">' +
              btn('编辑 / 改期', 'event', e.id) +
              btn('删除', 'delete_event', e.id, 'danger-btn') +
            '</div>' +
          '</div>';
        }).join('') || '<p class="muted">点选左侧日期，或点击右上角「新安排」计划下一次学习。</p>') +
      '</section>' +
    '</div>';
}

function eventForm(id, date) {
  const e = s.events.find(e => e.id === id) || {};
  dialog(
    id ? '编辑学习安排' : '新建学习安排',
    field('学习内容', 'et', e.title) +
    field('上课时间', 'when', e.time || (date || month.getFullYear() + '-' + pad(month.getMonth() + 1) + '-' + pad(month.getDate())) + 'T19:00', 'datetime-local'),
    async () => {
      await api('event', { id: e.id, title: $('et').value, time: $('when').value });
      month = new Date($('when').value);
    }
  );
}

// 统一事件委托
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  try {
    if (b.dataset.page) {
      page = b.dataset.page;
      await draw();
      return;
    }
    const a = b.dataset.act, id = b.dataset.id;
    if (!a) return;

    if (a === 'home') {
      page = '教学对话';
      await draw();
      return;
    }
    if (a === 'go_teacher') {
      page = '我的老师';
      await draw();
      return;
    }
    if (a === 'toggle_theme') {
      applyTheme(theme === 'obsidian' ? 'atelier' : 'obsidian');
      if (page === '设置') settings();
      return;
    }
    if (a === 'set_theme') {
      applyTheme(id);
      if (page === '设置') settings();
      return;
    }
    if (a === 'copy_folder') {
      await navigator.clipboard.writeText(s.folder);
      notice('教材目录路径已复制');
      return;
    }
    if (a === 'starter') {
      const msgEl = $('msg');
      if (msgEl && !msgEl.disabled) {
        draft().text = id;
        msgEl.value = id;
        autoGrow(msgEl);
        msgEl.focus();
      }
      return;
    }
    if (a === 'history') {
      dialog('历史对话', '<div class="history-list">' + s.chats.map(c => btn(c.title, 'source', c.id)).join('') + '</div>');
      return;
    }
    if (a === 'source' || a === 'chat_pick' || a === 'new' || a === 'chat') {
      if ($('dialog').open) $('dialog').close();
      if (a === 'new') chat = await api('new');
      if (a === 'source' || a === 'chat_pick') chat = id;
      page = '教学对话';
      await refresh();
      return;
    }
    if (a === 'retry') await send(id);
    if (a === 'recover') {
      const data = await api('recover', { id });
      drafts.set(chat, { text: data.text, files: data.files.map(f => ({ ...f, local: f.id })) });
      await draw();
      $('msg').focus();
    }
    if (a === 'attach') $('pick').click();
    if (a === 'remove') {
      draft().files = draft().files.filter(f => f.local !== id);
      attachments();
    }
    if (a === 'open') { book = id; page = '学习教材'; await draw(); }
    if (a === 'config') { page = '设置'; await draw(); }
    if (a === 'saveConfig' || a === 'test') {
      b.disabled = true;
      try {
        await saveConfig();
        $('result').textContent = a === 'test' ? '正在连接…' : '已保存';
        if (a === 'test') $('result').textContent = await api('test');
      } catch (e) {
        $('result').textContent = e.message;
      } finally {
        b.disabled = false;
      }
    }
    if (a === 'persona') {
      await api('persona', { text: $('persona').value });
      await refresh();
      notice('人设已保存');
    }
    if (a === 'avatar') $('picture').click();
    if (a === 'note') note(id);
    if (a === 'delete_note' || a === 'delete_event') {
      await api(a, { id });
      await refresh();
    }
    if (a === 'prev' || a === 'next') {
      month = new Date(month.getFullYear(), month.getMonth() + (a === 'next' ? 1 : -1), 1);
      calendar();
    }
    if (a === 'today_month') {
      month = new Date();
      calendar();
    }
    if (a === 'event' || a === 'day') eventForm(id, a === 'day' ? id : null);
  } catch (e) {
    fail(e);
  }
});

// 桌面宿主心跳保活与窗口关闭通知（避免 Edge 复用进程导致本机服务提前关闭）
setInterval(() => api('ping').catch(() => {}), 2000);
window.addEventListener('pagehide', () => {
  if (navigator.sendBeacon) navigator.sendBeacon('/rpc/bye?t=' + encodeURIComponent(token));
});

refresh().catch(fail);
