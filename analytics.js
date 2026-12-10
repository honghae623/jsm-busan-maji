/* BUSAN MAJI · Amplitude tracking (GitHub Pages build only).
   Event names follow the guidebook 3-6 tracking plan. */
(function(){
  var KEY = "6514a0a54ba003b4848fe35482780201";
  var PAGE = document.documentElement.getAttribute("data-page") || "landing";
  /* GA4: same events as Amplitude. gtag.js loads on the live site only,
     so previews and local tests are not counted. */
  var GA_ID = "G-WHC27S112D";
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  gtag("js", new Date());
  gtag("config", GA_ID);
  if(location.hostname === "jsm-busan-maji.vercel.app"){
    var tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(tag);
  }
  // "items" and "source" mean something else in GA4, so they are renamed there
  function gaTrack(name, props){
    var p = {};
    for(var k in props) p[k === "items" ? "item_ids" : k === "source" ? "list_source" : k] = props[k];
    gtag("event", name, p);
  }
  function amp(){ return window.amplitude; }
  try{
    amp().init(KEY, {
      defaultTracking: { attribution: true, pageViews: true, sessions: true, formInteractions: false, fileDownloads: false }
    });
  }catch(e){} // Amplitude blocked: GA4 below still works
  function track(name, props){
    props = props || {}; props.page = PAGE; props.lang = document.documentElement.lang; props.tracking_version = 2;
    try{ amp().track(name, props); }catch(e){}
    try{ gaTrack(name, props); }catch(e){}
  }
  window.majiTrack = track;
  function on(sel, fn){ document.addEventListener("click", function(ev){ var el = ev.target.closest && ev.target.closest(sel); if(el) fn(el, ev); }, true); }
  function channelOf(a){
    var h = (a.getAttribute("href") || "");
    if(h.indexOf("instagram") > -1) return "instagram";
    if(h.indexOf("x.com") > -1) return "x";
    if(h.indexOf("weibo") > -1) return "weibo";
    if(h.indexOf("xiaohongshu") > -1) return "xiaohongshu";
    if(h.indexOf("youtube") > -1) return "youtube";
    return "other";
  }

  // shared: language buttons, follow / SNS buttons, official store link
  on(".langs button", function(b){ track("select_language", { language: b.dataset.lang }); });
  on(".sns a, .sns-follow a, .follow a", function(a){
    var where = a.closest(".sns") ? "step4" : a.closest(".sns-follow") ? "footer" : "kit_review";
    track("click_sns", { channel: channelOf(a), location: where });
  });
  on('.more a', function(){ track("select_promotion", { promotion_name: "busan_maji", location: PAGE }); });

  if(PAGE === "landing"){
    on('a.map-link', function(){ track("click_map", { provider: "naver" }); });
    on('a[href="#visit"]', function(a){
      track("click_find_booth", { location: a.closest(".hero") ? "hero" : a.closest(".final") ? "bottom" : "other" });
    });
    document.querySelectorAll(".faq details").forEach(function(d, i){
      d.addEventListener("toggle", function(){ if(d.open) track("faq_open", { question_no: "q" + (i + 1) }); });
    });
    /* "viewed" = the element stayed across the middle of the screen for 1 second.
       Works for sections taller than the screen, and ignores fly-bys when a
       link smooth-scrolls past. Clicks are never recorded from here. */
    if("IntersectionObserver" in window){
      var watch = function(els, send){
        var done = [], timers = [];
        var io = new IntersectionObserver(function(es){
          es.forEach(function(e){
            var i = els.indexOf(e.target);
            clearTimeout(timers[i]);
            if(e.isIntersecting && !done[i]) timers[i] = setTimeout(function(){ done[i] = 1; io.unobserve(els[i]); send(els[i], i); }, 1000);
          });
        }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
        els.forEach(function(el){ io.observe(el); });
      };
      var sections = ["how", "products", "visit", "faq"].map(function(id){ return document.getElementById(id); }).filter(Boolean);
      watch(sections, function(el){ track("view_section", { section_id: el.id }); });
      // step_no is the order on screen; step_id is the text key, which stays the same if steps are reordered
      watch([].slice.call(document.querySelectorAll("#how .steps > li")), function(el, i){
        var t = el.querySelector("h3 [data-i18n]");
        track("view_step", { step_no: i + 1, step_id: t ? t.getAttribute("data-i18n").split("_")[0] : "" });
      });
    }
  }

  if(PAGE === "kit"){
    function sendList(){
      var parts = (location.hash || "").replace(/^#/, "").split("-").filter(Boolean);
      var items = parts.filter(function(p){ return /^\d+(x[A-Za-z0-9]{1,8})?$/.test(p); });
      track("view_item_list", { item_count: items.length, items: items.join(","), is_sample: items.length === 0, course: parts.indexOf("e") > -1 ? "express" : "makeup", discount: (function(){ for(var i=0;i<parts.length;i++){ var m=/^d(\d+)$/.exec(parts[i]); if(m) return +m[1]; } return null; })(), source: /utm_source=luggage_tag/.test(location.search) ? "luggage_tag" : "qr" });
    }
    sendList();
    window.addEventListener("hashchange", sendList);
    on(".tags button", function(b){
      var t = b.id === "tagall" ? "both" : (b.dataset.copy || "").replace("#", "").toLowerCase();
      track("copy_hashtag", { tag: t });
    });
  }

  if(PAGE === "desk"){
    on("#issue", function(){
      var u = (document.getElementById("url") || {}).value || "";
      var parts = u.split("#")[1] ? u.split("#")[1].split("-") : [];
      var lang = parts[0] === "zh" ? "zh-" + parts[1] : parts[0];
      var items = parts.filter(function(p){ return /^\d+(x[A-Za-z0-9]{1,8})?$/.test(p); });
      var btn = document.getElementById("issue").dataset;
      track("generate_qr", { visit_source: btn.source || "no_answer", visit_direction: btn.direction || "no_answer", customer_language: lang || "", course: parts.indexOf("e") > -1 ? "express" : "makeup", item_count: items.length, items: items.join(","), discount: (function(){ for(var i=0;i<parts.length;i++){ var m=/^d(\d+)$/.exec(parts[i]); if(m) return +m[1]; } return null; })() });
    });
  }
})();
