/* 딱딜 기획전 전용 페이지 공용 렌더러 (예: /xmas)
   - 페이지가 열릴 때 이 함수로 목록을 다시 그리고,
   - 매일 아침 갱신 작업도 같은 함수로 정적 HTML(<!--XIDX-->, <!--XSSR-->)과 JSON-LD를 만들어 넣는다.
   데이터 형식은 메인 페이지 기획전과 같다(pc가 있으면 전용 페이지 subId 링크 ddPg<Key>로 쓰고, 없으면 code): {id,code,pc,name,sale,orig,img,pt,rc,ra,tag,n,unit,note,con,nr(1이면 리뷰를 읽지 않고 상품 구성으로 쓴 설명)} */
(function () {
  var CDN = "https://thumbnail.coupangcdn.com/thumbnails/remote/";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function won(n) { return Number(n).toLocaleString("ko-KR") + "원"; }
  function rate(d) { return d.orig > d.sale ? Math.round((1 - d.sale / d.orig) * 100) : 0; } /* 정가를 모르면(orig 0) 할인율 숨김 */
  function md2(s) { return s ? +s.slice(5, 7) + "/" + +s.slice(8, 10) : ""; }
  function src(d) { return /^https?:/.test(d.img || "") ? d.img : CDN + "492x492ex/" + d.img; }
  /* 가격대 섹션(2026-12-06): 상품에 pr:1이 하나라도 있으면 판매가 오름차순으로 놓고 가격대 제목을 붙인다 */
  var TIERS = [[10000, "1만원 이하"], [30000, "1만~3만원"], [50000, "3만~5만원"], [100000, "5만~10만원"], [Infinity, "10만원 이상"]];
  function tierOf(d) { for (var i = 0; i < TIERS.length; i++) if (d.sale <= TIERS[i][0]) return TIERS[i][1]; return ""; }
  function order(L) { L = L || []; return L.some(function (d) { return d.pr; }) ? L.slice().sort(function (a, b) { return a.sale - b.sale; }) : L; }
  function attrs(d) { return 'href="https://link.coupang.com/a/' + esc(d.pc || d.code) + '" target="_blank" rel="sponsored nofollow noopener" data-id="' + esc(d.id) + '"'; }

  window.ddEvIndex = function (L) {
    return '<ol class="xidx">' + order(L).map(function (d, i) {
      return '<li><a href="#x-' + esc(d.id) + '"><span class="no">' + (i + 1) + '</span><span class="nm">' + esc(d.name) +
        '</span><span class="pr">' + won(d.sale) + '</span></a></li>';
    }).join("") + "</ol>";
  };

  window.ddEvCards = function (L) {
    var O = order(L), tiered = O !== L && O.length > 0, last = "";
    return O.map(function (d, i) {
      var r = rate(d), t = tiered ? tierOf(d) : "", head = "";
      if (t && t !== last) { head = '<h3 class="xtier">' + t + "</h3>"; last = t; }
      return head + cardHtml(d, i, r);
    }).join("");
  };

  function cardHtml(d, i, r) {
      var unit = d.n > 0 ? '<span class="punit">' + (/^\d/.test(d.unit) ? "" : "1") + esc(d.unit) + "당 <b>" + won(Math.round(d.sale / d.n)) + "</b></span>" : "";
      return '<article class="xcard" id="x-' + esc(d.id) + '"><div class="in">' +
        '<div class="xc-top"><span class="xc-no">' + (i + 1) + '</span><span class="ptag">' + esc(d.tag) + "</span>" + unit + "</div>" +
        '<a class="xc-main" ' + attrs(d) + ">" +
          '<div class="pthumb"><img src="' + esc(src(d)) + '" alt="' + esc(d.name) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>' +
          '<div class="pinfo"><h3 class="pname">' + esc(d.name) + "</h3>" +
            '<div class="price-row">' + (r > 0 ? '<span class="rate">' + r + "%</span>" : "") + '<span class="price">' + won(d.sale) + "</span></div>" +
            (r > 0 || d.pt === "wow" ? '<div class="sub">' + (r > 0 ? "<s>" + won(d.orig) + "</s>" : "") + (d.pt === "wow" ? '<span class="wow">와우가</span>' : "") + "</div>" : "") +
            (d.ra > 0 || d.rc > 0 ? '<div class="pstar">' + (d.ra > 0 ? "<span>★</span> " + Number(d.ra).toFixed(1) + " · " : "") + "리뷰 " + Number(d.rc).toLocaleString("ko-KR") + "개</div>" : "") +
            (d.ck || d.pd ? '<div class="pdate" style="margin-top:3px;font-size:11.5px;color:#8B95A1">' + [d.ck ? (d.nr ? "평점 " : "평점·리뷰 요약 ") + md2(d.ck) + " 확인" : "", d.pd ? "가격 " + md2(d.pd) + " 기준" : ""].filter(Boolean).join(" · ") + "</div>" : "") +
          "</div></a>" +
        '<p class="pnote"><em>' + (d.nr ? "상품 소개" : "리뷰 요약") + '</em>' + esc(d.note) + "</p>" +
        (d.con ? '<p class="pcon">아쉬운 점 · ' + esc(d.con) + "</p>" : "") +
        '<a class="xc-cta" ' + attrs(d) + ">쿠팡에서 지금 가격 보기</a>" +
      "</div></article>";
  }

  /* opts: {url, name, desc, kst:'YYYY-MM-DD', dateText:'M월 D일'} */
  window.ddEvLd = function (L, o) {
    var S = "https://ddakdeal.github.io/";
    var g = [
      { "@type": "WebPage", "@id": o.url + "#page", "url": o.url, "name": o.name, "description": o.desc, "isPartOf": { "@id": S + "#site" }, "dateModified": o.kst, "inLanguage": "ko-KR" },
      { "@type": "BreadcrumbList", "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "딱딜", "item": S },
        { "@type": "ListItem", "position": 2, "name": o.name, "item": o.url } ] },
      { "@type": "ItemList", "name": o.name + " " + (L || []).length + "가지 (" + o.dateText + " 기준)", "numberOfItems": (L || []).length,
        "itemListElement": order(L).map(function (d, i) { return { "@type": "ListItem", "position": i + 1, "name": d.name, "url": o.url + "#x-" + d.id }; }) }
    ];
    return JSON.stringify({ "@context": "https://schema.org", "@graph": g }).replace(/</g, "\\u003c");
  };
})();
