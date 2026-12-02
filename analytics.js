/* BUSAN MAJI · Amplitude tracking (GitHub Pages build only).
   Event names follow the guidebook 3-6 tracking plan. */
(function(){
  var KEY = "6514a0a54ba003b4848fe35482780201";
  var PAGE = document.documentElement.getAttribute("data-page") || "landing";
  function amp(){ return window.amplitude; }
  try{
    amp().init(KEY, {
      defaultTracking: { attribution: true, pageViews: true, sessions: true, formInteractions: false, fileDownloads: false }
    });
  }catch(e){ return; }
  function track(name, props){
    try{ props = props || {}; props.page = PAGE; props.lang = document.documentElement.lang; amp().track(name, props); }catch(e){}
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
    on(".hero .ctas a, .final .btn", function(a){
      track("click_cta", { cta_label: a.textContent.trim(), location: a.closest(".hero") ? "hero" : "bottom" });
    });
    document.querySelectorAll(".faq details").forEach(function(d, i){
      d.addEventListener("toggle", function(){ if(d.open) track("faq_open", { question_no: "q" + (i + 1) }); });
    });
    if("IntersectionObserver" in window){
      var seen = {};
      var io = new IntersectionObserver(function(es){
        es.forEach(function(e){
          var id = e.target.id;
          if(e.isIntersecting && !seen[id]){ seen[id] = 1; track("view_section", { section_id: id }); if(id === "visit") track("click_find_booth", { location: "scroll" }); }
        });
      }, { threshold: .5 });
      ["how", "looks", "products", "visit", "faq"].forEach(function(id){ var el = document.getElementById(id); if(el) io.observe(el); });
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
      track("generate_qr", { customer_language: lang || "", course: parts.indexOf("e") > -1 ? "express" : "makeup", item_count: items.length, items: items.join(","), discount: (function(){ for(var i=0;i<parts.length;i++){ var m=/^d(\d+)$/.exec(parts[i]); if(m) return +m[1]; } return null; })() });
    });
  }
})();
