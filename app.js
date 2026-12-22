(function () {
  "use strict";

  const STORE_KEY = "friendsphere-demo-v1";
  const starterPosts = [
    { id: "starter-1", author: "Milo", avatar: "M", tone: "mint", time: "12 min ago", text: "Made it to the top of the climbing wall today! My hands are still wiggly 😄", likes: 3, liked: false, audience: "Friends", emoji: "🧗" },
    { id: "starter-2", author: "Ava", avatar: "A", tone: "peach", time: "1 hour ago", text: "My tiny garden has its first tomato! It’s about the size of a blueberry 🍅🌱", likes: 5, liked: false, audience: "Friends", emoji: "🍅" },
    { id: "starter-3", author: "Noah", avatar: "N", tone: "blue", time: "Yesterday", text: "Drawing a dragon with very fancy sneakers. What should I name it?", likes: 2, liked: false, audience: "Friends", emoji: "🐉" }
  ];
  const people = [
    { name: "Milo", avatar: "M", tone: "mint", description: "Loves climbing, jokes & mangoes" },
    { name: "Ava", avatar: "A", tone: "peach", description: "Garden helper and story-maker" },
    { name: "Noah", avatar: "N", tone: "blue", description: "Dragon drawer, big imagination" },
    { name: "Zoe", avatar: "Z", tone: "yellow", description: "Dance breaks & silly songs" },
    { name: "Leo", avatar: "L", tone: "lavender", description: "LEGO builder and bug spotter" },
    { name: "Ivy", avatar: "I", tone: "pink", description: "Bookworm with a joke collection" }
  ];

  let state = loadState();
  let authMode = "signup";
  let parentUnlocked = false;
  let toastTimer;

  function loadState() {
    try {
      const saved = localStorage.getItem(STORE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed.nickname === "string" && typeof parsed.pin === "string" &&
        Array.isArray(parsed.posts) && parsed.settings && typeof parsed.settings === "object"
        ? parsed
        : null;
    } catch (error) {
      console.error("Could not read Friendsphere demo data.", error);
      return null;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Could not save Friendsphere demo data.", error);
      showToast("Your browser couldn’t save this demo. Check its local storage settings.");
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.add("hidden"); }, 3400);
  }

  function setView(viewId) {
    document.querySelectorAll(".view").forEach(function (view) { view.classList.add("hidden"); });
    document.getElementById(viewId).classList.remove("hidden");
    document.querySelector(".topbar").classList.toggle("hidden", viewId === "app-view");
    window.scrollTo(0, 0);
  }

  function startAuth(mode) {
    authMode = mode;
    const isSignup = mode === "signup";
    document.getElementById("auth-kicker").textContent = isSignup ? "YOUR LITTLE PLANET IS WAITING" : "WELCOME BACK TO YOUR PLANET";
    document.getElementById("auth-title").innerHTML = isSignup ? "Let’s make your<br>little corner." : "Welcome back,<br>friend.";
    document.getElementById("auth-subtitle").textContent = isSignup
      ? "A grown-up should help set this up. Your demo stays on this device."
      : "Enter the nickname and family PIN from this browser’s demo setup.";
    renderAuthForm();
    setView("auth-view");
  }

  function renderAuthForm(errorText) {
    const container = document.getElementById("auth-form-container");
    if (authMode === "signup") {
      container.innerHTML = `
        <form id="signup-form">
          <label class="form-field">Your nickname
            <input name="nickname" maxlength="20" required autocomplete="nickname" placeholder="A name you like" aria-label="Your nickname">
            <span class="form-hint">Use a nickname — not your full name.</span>
          </label>
          <label class="form-field">Grown-up’s family PIN
            <input name="pin" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" required placeholder="4–8 digits" aria-label="Grown-up family PIN">
            <span class="form-hint">Choose a PIN together. This demo keeps it on this device only.</span>
          </label>
          <label class="form-field">Your age group
            <select name="age" required aria-label="Your age group"><option value="">Choose one</option><option>8–10</option><option>11–12</option><option>13–15</option><option>16+</option></select>
            <span class="form-hint">This demo doesn’t verify age or provide a real account.</span>
          </label>
          <button class="button button-dark auth-submit" type="submit">Create a demo space <span aria-hidden="true">↗</span></button>
          ${errorText ? `<p class="auth-error">${escapeHtml(errorText)}</p>` : ""}
        </form>
        <p class="auth-switch">Already made a demo? <button class="inline-link" data-action="login">Sign in</button></p>`;
    } else {
      container.innerHTML = `
        <form id="login-form">
          <label class="form-field">Your nickname<input name="nickname" maxlength="20" required autocomplete="nickname" placeholder="Your demo nickname"></label>
          <label class="form-field">Family PIN<input name="pin" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" required placeholder="4–8 digits"></label>
          <button class="button button-dark auth-submit" type="submit">Sign in to this demo <span aria-hidden="true">↗</span></button>
          ${errorText ? `<p class="auth-error">${escapeHtml(errorText)}</p>` : ""}
        </form>
        <p class="auth-switch">New to Friendsphere? <button class="inline-link" data-action="signup">Make a demo space</button></p>`;
    }
  }

  function createDemo(form) {
    const data = new FormData(form);
    const nickname = String(data.get("nickname") || "").trim();
    const pin = String(data.get("pin") || "").trim();
    const age = String(data.get("age") || "");
    if (nickname.length < 2) { renderAuthForm("Choose a nickname with at least 2 characters."); return; }
    if (!/^\d{4,8}$/.test(pin)) { renderAuthForm("The family PIN should be 4–8 digits."); return; }
    if (!age) { renderAuthForm("Choose an age group to continue."); return; }
    state = {
      nickname: nickname,
      pin: pin,
      age: age,
      posts: starterPosts.map(function (post) { return Object.assign({}, post); }),
      friends: ["Milo", "Ava", "Noah"],
      requests: [],
      settings: { quietTime: true, friendApproval: true, postReview: false },
      createdAt: Date.now()
    };
    if (!saveState()) return;
    enterApp();
    showToast("Your demo space is ready. This profile stays in this browser.");
  }

  function signIn(form) {
    const data = new FormData(form);
    const nickname = String(data.get("nickname") || "").trim();
    const pin = String(data.get("pin") || "").trim();
    if (!state || nickname.toLocaleLowerCase() !== String(state.nickname).toLocaleLowerCase() || pin !== state.pin) {
      renderAuthForm("That nickname and family PIN don’t match a demo on this device.");
      return;
    }
    enterApp();
  }

  function enterApp() {
    setView("app-view");
    renderProfile();
    showPage("feed");
  }

  function renderProfile() {
    if (!state) return;
    const initial = escapeHtml(state.nickname.charAt(0).toUpperCase());
    document.getElementById("sidebar-name").textContent = state.nickname;
    document.getElementById("sidebar-avatar").textContent = initial;
    document.getElementById("top-avatar").textContent = initial;
    document.getElementById("friend-count").textContent = String((state.friends || []).length);
  }

  function setActiveNav(page) {
    document.querySelectorAll(".side-nav .nav-link").forEach(function (link) {
      link.classList.toggle("active", link.dataset.action === page);
    });
  }

  function showPage(page) {
    if (!state) { setView("landing-view"); return; }
    setView("app-view");
    setActiveNav(page);
    const labels = {
      feed: ["YOUR LITTLE PLANET", "Home"],
      friends: ["PEOPLE YOU KNOW", "Friends"],
      family: ["GROWN-UPS, THIS WAY", "Family corner"]
    };
    document.getElementById("page-kicker").textContent = labels[page][0];
    document.getElementById("page-title").innerHTML = `${labels[page][1]} <span class="title-spark">✳</span>`;
    const content = document.getElementById("app-content");
    if (page === "feed") content.innerHTML = renderFeed();
    if (page === "friends") content.innerHTML = renderFriends();
    if (page === "family") content.innerHTML = renderFamily();
  }

  function renderFeed() {
    const name = escapeHtml(state.nickname);
    return `<section class="welcome-banner"><div class="section-kicker">A FRESH LITTLE HELLO</div><h2>Hey, ${name}! How’s your planet spinning?</h2><p>Share something kind, curious, or completely you. Your little circle is here to cheer you on.</p></section>
      <form class="composer" id="post-form"><div class="composer-top"><div class="avatar avatar-lavender">${escapeHtml(state.nickname.charAt(0).toUpperCase())}</div><textarea name="post" maxlength="280" placeholder="What’s a little moment you’d like to share?" aria-label="Write a post"></textarea></div><div class="composer-actions"><span class="composer-hint"><span>◉</span> Just your friends can see this</span><button class="button button-dark button-small" type="submit">Share a moment ↗</button></div></form>
      <div class="side-content-grid"><section class="feed-column"><div class="feed-heading"><h2>Little moments</h2><span>Your circle’s latest</span></div>${renderPosts()}</section><aside class="side-card"><h3>Your little circle <span style="color:#90978d;font-weight:400">(${(state.friends || []).length})</span></h3>${renderFriendList()}<button class="side-more" data-action="friends">Meet your friends →</button></aside></div>`;
  }

  function renderPosts() {
    const posts = (state.posts || []).slice().reverse();
    if (!posts.length) return `<div class="empty-state"><span>✳</span>Your feed is waiting for its first little moment.</div>`;
    return posts.map(function (post) {
      return `<article class="post-card" data-post-id="${escapeHtml(post.id)}">
        <div class="post-header"><div class="avatar avatar-${escapeHtml(post.tone || "lavender")}">${escapeHtml(post.avatar || post.author.charAt(0))}</div><div class="post-author"><b>${escapeHtml(post.author)}</b><small>${escapeHtml(post.time || "Just now")}</small></div><button class="post-menu" aria-label="Post options" data-action="post-info">···</button></div>
        ${post.emoji ? `<div class="post-photo" aria-label="Post illustration">${escapeHtml(post.emoji)}</div>` : ""}
        <p class="post-text">${escapeHtml(post.text)}</p>
        <div class="post-actions"><button class="post-action ${post.liked ? "liked" : ""}" data-action="like" data-id="${escapeHtml(post.id)}">${post.liked ? "♥" : "♡"} ${Number(post.likes) || 0} kind ${Number(post.likes) === 1 ? "thought" : "thoughts"}</button><span class="post-audience">◉ ${escapeHtml(post.audience || "Friends")}</span></div>
      </article>`;
    }).join("");
  }

  function renderFriendList() {
    const friends = (state.friends || []).map(function (name) { return people.find(function (person) { return person.name === name; }) || { name: name, avatar: name.charAt(0), tone: "lavender", description: "In your circle" }; });
    if (!friends.length) return `<p>Your circle is ready to grow with people you know.</p>`;
    return friends.slice(0, 4).map(function (friend) {
      return `<div class="side-friend"><div class="avatar avatar-${escapeHtml(friend.tone)}">${escapeHtml(friend.avatar)}</div><div><b>${escapeHtml(friend.name)}</b><small>In your circle</small></div></div>`;
    }).join("");
  }

  function renderFriends() {
    const friends = state.friends || [];
    const candidates = people.filter(function (person) { return !friends.includes(person.name); });
    const requests = (state.requests || []).map(function (name) { return people.find(function (person) { return person.name === name; }); }).filter(Boolean);
    return `<div class="friend-page-head"><div><h2>Your real-life circle</h2><p>In this demo, suggestions are pretend. Only add people you know.</p></div><span class="friend-status">${friends.length} in your circle</span></div>
      ${requests.length ? `<div class="panel-card" style="margin-bottom:14px"><h3>Requests to talk over with a grown-up</h3><p>These are demo requests only — no one has actually contacted you.</p><div class="friend-grid">${requests.map(friendCard).join("")}</div></div>` : ""}
      <div class="section-kicker" style="margin:5px 0 12px">SUGGESTED FRIENDS · DEMO PROFILES</div>
      ${candidates.length ? `<div class="friend-grid">${candidates.map(friendCard).join("")}</div>` : `<div class="empty-state"><span>♡</span>You’ve met all the demo friends. Your circle looks lovely.</div>`}
      <div class="safety-note" style="margin-top:15px">✳ <b>Real-life rule:</b> never share your address, school, phone number, or location with someone you only know online. Talk to your grown-up if anything feels off.</div>`;
  }

  function friendCard(friend) {
    const isFriend = (state.friends || []).includes(friend.name);
    const isRequested = (state.requests || []).includes(friend.name);
    const action = isFriend ? "remove-friend" : isRequested ? "cancel-request" : "add-friend";
    const label = isFriend ? "In your circle ✓" : isRequested ? "Request sent" : "Ask to add";
    return `<article class="friend-card"><div class="friend-card-top"><div class="avatar avatar-${escapeHtml(friend.tone)}">${escapeHtml(friend.avatar)}</div><div><b>${escapeHtml(friend.name)}</b><small>Demo profile</small></div></div><p>${escapeHtml(friend.description)}</p><span class="friend-status">${isFriend ? "In your circle" : "Suggested demo friend"}</span><button class="button ${isFriend ? "button-outline" : "button-dark"} button-small" data-action="${action}" data-name="${escapeHtml(friend.name)}">${label}</button></article>`;
  }

  function renderFamily() {
    if (!parentUnlocked) return renderFamilyLock();
    const settings = state.settings || {};
    return `<div class="family-panel"><section class="panel-card"><div class="section-kicker">A GROWN-UP’S CORNER</div><h2>Little boundaries, big peace of mind.</h2><p>Demo controls only — these switches do not enforce device limits or approve real activity.</p>
        ${(state.requests || []).length ? `<div class="family-requests"><h3>Connection requests to review</h3><p>These are pretend requests. In a real service, a verified grown-up would review each one.</p>${state.requests.map(familyRequestCard).join("")}</div>` : ""}
        ${settingRow("quietTime", "Quiet-time reminder", "A friendly reminder to take screen breaks.", settings.quietTime)}
        ${settingRow("friendApproval", "Check-in before adding friends", "Real services should use verified guardian approval.", settings.friendApproval)}
        ${settingRow("postReview", "Review posts together", "Make a moment to talk about what gets shared.", settings.postReview)}
        <div class="family-pin"><h3>Family PIN</h3><p>Used only for the local demo sign-in and this corner. It is not secure authentication.</p><button class="button button-outline button-small" data-action="change-pin">Change demo PIN</button> <button class="button button-outline button-small" data-action="clear-data">Clear this demo</button></div>
      </section><aside><section class="panel-card family-summary"><div class="section-kicker">YOUR DEMO AT A GLANCE</div><div class="summary-big">${(state.friends || []).length} <small>friends in your circle</small></div><p class="summary-copy">${(state.posts || []).length} little moments saved in this browser.</p><div class="safety-note">The display above is not a real screen-time tracker. Friendsphere demo data is stored on this device, not synced or backed up.</div></section><section class="panel-card" style="margin-top:13px"><h3>Family check-in</h3><p>Ask your child: “Would you feel good showing this post to someone you trust?”</p><button class="side-more" data-action="privacy">Read our privacy promise →</button></section></aside></div>`;
  }

  function renderFamilyLock(errorText) {
    return `<section class="panel-card family-lock"><div class="section-kicker">GROWN-UPS, THIS WAY</div><h2>Family corner</h2><p>Enter the family PIN to view this demo’s parent controls.</p><form id="family-pin-form"><label class="form-field">Family PIN<input name="pin" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" required placeholder="4–8 digits"></label><button class="button button-dark button-small" type="submit">Unlock family corner ↗</button>${errorText ? `<p class="auth-error">${escapeHtml(errorText)}</p>` : ""}</form><div class="prototype-note"><span>ⓘ</span><span>This is a local demo gate, not secure parent verification.</span></div></section>`;
  }

  function familyRequestCard(name) {
    const person = people.find(function (item) { return item.name === name; });
    if (!person) return "";
    return `<div class="family-request"><div class="avatar avatar-${escapeHtml(person.tone)}">${escapeHtml(person.avatar)}</div><div class="family-request-info"><b>${escapeHtml(person.name)}</b><small>Demo profile · not a real request</small></div><button class="button button-dark button-small" data-action="approve-friend" data-name="${escapeHtml(person.name)}">Approve</button><button class="text-button" data-action="decline-friend" data-name="${escapeHtml(person.name)}">Decline</button></div>`;
  }

  function settingRow(key, title, description, enabled) {
    return `<div class="setting-row"><div><b>${escapeHtml(title)}</b><small>${escapeHtml(description)}</small></div><button class="toggle" role="switch" aria-label="${escapeHtml(title)}" aria-checked="${enabled ? "true" : "false"}" data-action="toggle-setting" data-key="${key}"></button></div>`;
  }

  function handlePost(form) {
    const text = String(new FormData(form).get("post") || "").trim();
    if (!text) { showToast("Add a little moment before sharing."); return; }
    state.posts.push({ id: "post-" + Date.now(), author: state.nickname, avatar: state.nickname.charAt(0).toUpperCase(), tone: "lavender", time: "Just now", text: text, likes: 0, liked: false, audience: "Friends" });
    if (saveState()) {
      showPage("feed");
      showToast("Your little moment is in your demo feed.");
    }
  }

  function handleClick(event) {
    const actionElement = event.target.closest("[data-action]");
    if (!actionElement) return;
    const action = actionElement.dataset.action;
    if (action === "home") { setView("landing-view"); return; }
    if (action === "signup" || action === "login") { startAuth(action); return; }
    if (action === "demo") {
      if (!state) {
        state = { nickname: "Sunny", pin: "1234", age: "11–12", posts: starterPosts.map(function (post) { return Object.assign({}, post); }), friends: ["Milo", "Ava", "Noah"], requests: [], settings: { quietTime: true, friendApproval: true, postReview: false }, createdAt: Date.now() };
        saveState();
      }
      enterApp();
      showToast("You’re exploring a pretend demo. Nothing is sent or shared.");
      return;
    }
    if (action === "privacy") { setView("privacy-view"); return; }
    if (action === "feed" || action === "friends" || action === "family") { showPage(action); return; }
    if (action === "logout") { parentUnlocked = false; setView("landing-view"); showToast("Signed out of this local demo."); return; }
    if (action === "like") {
      const post = (state.posts || []).find(function (item) { return item.id === actionElement.dataset.id; });
      if (post) { post.liked = !post.liked; post.likes = Math.max(0, (Number(post.likes) || 0) + (post.liked ? 1 : -1)); saveState(); showPage("feed"); }
      return;
    }
    if (action === "post-info") { showToast("Demo posts are visible to your pretend circle only."); return; }
    if (action === "add-friend") {
      const name = actionElement.dataset.name;
      if (state.settings.friendApproval) {
        if (!state.requests.includes(name)) state.requests.push(name);
        saveState();
        showPage("friends");
        showToast("Demo request noted. A grown-up would approve real connections.");
      } else {
        state.friends.push(name);
        saveState();
        renderProfile();
        showPage("friends");
        showToast("Added a pretend demo friend.");
      }
      return;
    }
    if (action === "cancel-request") {
      state.requests = state.requests.filter(function (name) { return name !== actionElement.dataset.name; });
      saveState(); showPage("friends"); return;
    }
    if (action === "approve-friend" || action === "decline-friend") {
      const name = actionElement.dataset.name;
      state.requests = state.requests.filter(function (requestedName) { return requestedName !== name; });
      if (action === "approve-friend" && !state.friends.includes(name)) state.friends.push(name);
      saveState(); renderProfile(); showPage("family");
      showToast(action === "approve-friend" ? "Pretend request approved for this demo." : "Pretend request declined.");
      return;
    }
    if (action === "remove-friend") {
      state.friends = state.friends.filter(function (name) { return name !== actionElement.dataset.name; });
      saveState(); renderProfile(); showPage("friends"); showToast("Removed from your pretend circle."); return;
    }
    if (action === "toggle-setting") {
      const key = actionElement.dataset.key;
      state.settings[key] = !state.settings[key];
      saveState();
      showPage("family");
      showToast("Demo setting updated on this device.");
      return;
    }
    if (action === "change-pin") {
      const pin = window.prompt("Choose a new family PIN (4–8 digits):");
      if (pin === null) return;
      if (!/^\d{4,8}$/.test(pin)) { showToast("PIN needs to be 4–8 digits."); return; }
      state.pin = pin;
      if (saveState()) showToast("Demo PIN changed on this device.");
      return;
    }
    if (action === "clear-data") {
      if (!window.confirm("Clear all Friendsphere demo posts, friends, and settings from this browser?")) return;
      try {
        localStorage.removeItem(STORE_KEY);
        state = null;
        setView("landing-view");
        showToast("This browser’s Friendsphere demo data was cleared.");
      } catch (error) {
        console.error("Could not clear Friendsphere demo data.", error);
        showToast("Your browser couldn’t clear this demo. Check its local storage settings.");
      }
    }
  }

  document.addEventListener("click", handleClick);
  document.addEventListener("submit", function (event) {
    if (event.target.id === "signup-form") { event.preventDefault(); createDemo(event.target); }
    if (event.target.id === "login-form") { event.preventDefault(); signIn(event.target); }
    if (event.target.id === "post-form") { event.preventDefault(); handlePost(event.target); }
    if (event.target.id === "family-pin-form") {
      event.preventDefault();
      const pin = String(new FormData(event.target).get("pin") || "");
      if (pin !== state.pin) { document.getElementById("app-content").innerHTML = renderFamilyLock("That PIN doesn’t match this demo."); return; }
      parentUnlocked = true;
      showPage("family");
    }
  });
  if (state && state.nickname && state.posts && state.settings) {
    state.friends = Array.isArray(state.friends) ? state.friends : [];
    state.requests = Array.isArray(state.requests) ? state.requests : [];
    state.posts = Array.isArray(state.posts) ? state.posts : [];
  } else {
    state = null;
  }
})();
