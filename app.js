(() => {
  "use strict";
  const API = window.XY_CONFIG?.anilistEndpoint || "https://graphql.anilist.co";
  const $ = (id) => document.getElementById(id);
  const state = { lang: localStorage.getItem("xy-lang") || "zh", current: null, player: null, sourceAnime: null };
  const copy = {
    zh: {navHome:"首页",navDiscover:"发现",navTrending:"排行榜",navLibrary:"收藏",heroEyebrow:"探索你的下一段故事",heroTitleA:"进入",heroTitleB:"的无限宇宙。",heroText:"发现新番、重温经典，在属于你的星空里收藏每一个故事。",exploreNow:"开始探索",seeRanking:"查看排行榜",statAnime:"动漫世界",statLanguages:"界面语言",statStories:"精彩故事",discoverTitle:"发现你喜欢的动漫",search:"搜索",trendingTitle:"人气精选",tabTrending:"人气",tabPopular:"热门",tabSeason:"本季",rankingTitle:"口碑排行榜",rankingSub:"来自 AniList 动漫资料",libraryTitle:"我的收藏",librarySub:"保存在当前设备",emptyLibrary:"还没有收藏，去发现喜欢的动漫吧。",historyTitle:"最近浏览",footerNote:"动漫资料由 AniList 提供。视频播放需要你自行添加有权使用的媒体地址。",openPlayer:"打开播放器 ↗",addFavorite:"♡ 收藏",removeFavorite:"♥ 已收藏",episodesTitle:"剧集 / 播放源",episodeHint:"AniList 提供作品资料，不提供视频文件。请添加你拥有播放权的 MP4 或 M3U8 地址。",sourceLabel:"媒体地址",loadSource:"加载播放",playerHelp:"仅使用你拥有授权或合法访问权限的媒体地址。视频服务器必须允许跨域访问（CORS）。",searchPlaceholder:"搜索动漫名称 / Search anime...",noResults:"没有找到相关动漫",searching:"正在搜索...",apiError:"暂时无法连接 AniList，请稍后重试。",sourcePrompt:"请输入有授权的 MP4 或 M3U8 地址。",badUrl:"请输入有效的 HTTP(S) 视频地址。",loaded:"已加载媒体地址。",noSource:"尚未添加播放源。",saved:"已加入收藏",unsaved:"已取消收藏"},
    en: {navHome:"Home",navDiscover:"Discover",navTrending:"Top Rated",navLibrary:"Watchlist",heroEyebrow:"DISCOVER YOUR NEXT STORY",heroTitleA:"Enter the",heroTitleB:"infinite anime universe.",heroText:"Discover new releases, revisit classics, and collect stories beneath your own stars.",exploreNow:"Explore Now",seeRanking:"View Rankings",statAnime:"Anime Universe",statLanguages:"Languages",statStories:"Great Stories",discoverTitle:"Find Your Favorite Anime",search:"Search",trendingTitle:"Featured Anime",tabTrending:"Trending",tabPopular:"Popular",tabSeason:"This Season",rankingTitle:"Top Rated Anime",rankingSub:"Anime metadata by AniList",libraryTitle:"My Watchlist",librarySub:"Saved on this device",emptyLibrary:"Your watchlist is empty. Discover something you love.",historyTitle:"Recently Viewed",footerNote:"Anime metadata is provided by AniList. Add your own authorized media URLs for video playback.",openPlayer:"Open Player ↗",addFavorite:"♡ Watchlist",removeFavorite:"♥ Saved",episodesTitle:"Episodes / Sources",episodeHint:"AniList provides anime metadata, not video files. Add an MP4 or M3U8 URL you are authorized to use.",sourceLabel:"Media URL",loadSource:"Load Video",playerHelp:"Use only media you own or are authorized to access. The video host must allow cross-origin requests (CORS).",searchPlaceholder:"Search anime title...",noResults:"No anime found",searching:"Searching...",apiError:"Could not reach AniList. Please try again.",sourcePrompt:"Enter an authorized MP4 or M3U8 URL.",badUrl:"Enter a valid HTTP(S) video URL.",loaded:"Media URL loaded.",noSource:"No source has been added yet.",saved:"Added to watchlist",unsaved:"Removed from watchlist"}
  };
  const t = (key) => copy[state.lang][key] || key;
  const titleOf = (m) => m.title?.english || m.title?.romaji || m.title?.native || "Untitled";
  const gql = async (query, variables={}) => {
    const res = await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});
    if(!res.ok) throw new Error("HTTP "+res.status);
    const json = await res.json();
    if(json.errors?.length) throw new Error(json.errors[0].message);
    return json.data;
  };
  const mediaFields = `id title { romaji english native } coverImage { extraLarge large } bannerImage description(asHtml:false) averageScore seasonYear episodes status format genres siteUrl`;
  const mediaQuery = `query($sort:[MediaSort],$season:MediaSeason,$seasonYear:Int){Page(page:1,perPage:18){media(type:ANIME,sort:$sort,season:$season,seasonYear:$seasonYear){${mediaFields}}}}`;
  function card(m) {
    const el=document.createElement("article"); el.className="anime-card"; el.tabIndex=0;
    const cover=document.createElement("div"); cover.className="cover-wrap";
    const img=document.createElement("img"); img.loading="lazy"; img.src=m.coverImage?.large||""; img.alt=titleOf(m);
    const score=document.createElement("span"); score.className="score"; score.textContent=m.averageScore?`★ ${(m.averageScore/10).toFixed(1)}`:"✦ Anime";
    const fav=document.createElement("button"); fav.className="card-fav"; fav.type="button"; fav.textContent=isSaved(m.id)?"♥":"♡"; fav.setAttribute("aria-label","Toggle watchlist");
    fav.addEventListener("click",e=>{e.stopPropagation();toggleSaved(m);fav.textContent=isSaved(m.id)?"♥":"♡";renderLibrary();toast(isSaved(m.id)?t("saved"):t("unsaved"));});
    cover.append(img,score,fav);
    const name=document.createElement("h3");name.className="card-title";name.textContent=titleOf(m);
    const sub=document.createElement("div");sub.className="card-sub";sub.textContent=[m.seasonYear,m.format,m.episodes?`${m.episodes} eps`:""].filter(Boolean).join(" · ");
    el.append(cover,name,sub);el.addEventListener("click",()=>showDetail(m));el.addEventListener("keydown",e=>{if(e.key==="Enter")showDetail(m);});return el;
  }
  function renderGrid(id,items,empty=t("noResults")) {const node=$(id);node.innerHTML="";if(!items?.length){const e=document.createElement("div");e.className="empty-state";e.textContent=empty;node.append(e);return;}items.forEach(m=>node.append(card(m)));}
  async function loadFeatured(mode="TRENDING") {
    const grid=$("featuredGrid");grid.innerHTML='<div class="loading-state">✦ Loading anime universe...</div>';
    try {const sort=mode==="POPULAR"?"POPULARITY_DESC":"TRENDING_DESC";let vars={sort:[sort]};if(mode==="THIS_SEASON"){const d=new Date();vars.season=["WINTER","SPRING","SUMMER","FALL"][Math.floor(d.getMonth()/3)];vars.seasonYear=d.getFullYear();vars.sort=["POPULARITY_DESC"];}
      const data=await gql(mediaQuery,vars);renderGrid("featuredGrid",data.Page.media);const first=data.Page.media[0];if(first){$("heroImage").src=first.bannerImage||first.coverImage.extraLarge||first.coverImage.large;$("heroAnimeTitle").textContent=titleOf(first);}
    }catch(e){grid.textContent=t("apiError");}
  }
  async function loadRanking(){try{const d=await gql(mediaQuery,{sort:["SCORE_DESC"]});renderGrid("rankingGrid",d.Page.media);}catch(e){$("rankingGrid").textContent=t("apiError");}}
  async function searchAnime(q){if(!q.trim())return;const grid=$("featuredGrid");grid.innerHTML=`<div class="loading-state">${t("searching")}</div>`;try{const query=`query($search:String){Page(page:1,perPage:24){media(search:$search,type:ANIME,sort:SEARCH_MATCH){${mediaFields}}}}`;const d=await gql(query,{search:q.trim()});renderGrid("featuredGrid",d.Page.media);$("discover").scrollIntoView({behavior:"smooth"});}catch(e){grid.textContent=t("apiError");}}
  const saved=()=>JSON.parse(localStorage.getItem("xy-saved")||"[]");
  const history=()=>JSON.parse(localStorage.getItem("xy-history")||"[]");
  function isSaved(id){return saved().some(x=>x.id===id);}
  function toggleSaved(m){let arr=saved();arr=isSaved(m.id)?arr.filter(x=>x.id!==m.id):[m,...arr.filter(x=>x.id!==m.id)];localStorage.setItem("xy-saved",JSON.stringify(arr.slice(0,100)));}
  function renderLibrary(){renderGrid("libraryGrid",saved(),t("emptyLibrary"));}
  function addHistory(m){const arr=[m,...history().filter(x=>x.id!==m.id)].slice(0,12);localStorage.setItem("xy-history",JSON.stringify(arr));renderGrid("historyGrid",arr,"");}
  function showDetail(m){state.current=m;addHistory(m);$("detailCover").src=m.coverImage?.extraLarge||m.coverImage?.large||"";$("detailCover").alt=titleOf(m);$("detailTitle").textContent=titleOf(m);$("detailNative").textContent=m.title?.native||m.title?.romaji||"";$("detailMeta").textContent=[m.seasonYear,m.format,m.status].filter(Boolean).join(" / ");$("detailDescription").textContent=(m.description||"No description available.").replace(/<[^>]*>/g,"");$("detailTags").innerHTML="";(m.genres||[]).forEach(g=>{const s=document.createElement("span");s.textContent=g;$("detailTags").append(s);});$("favoriteBtn").textContent=isSaved(m.id)?t("removeFavorite"):t("addFavorite");$("episodeList").innerHTML="";const srcs=(window.XY_CONFIG?.videoSources||[]).filter(s=>s.animeId===m.id);if(srcs.length){srcs.forEach(s=>{const b=document.createElement("button");b.textContent=s.label||`Episode ${s.episode||""}`;b.onclick=()=>openPlayer(m,s.url);$("episodeList").append(b);});}else{$("episodeList").textContent=t("noSource");}$("detailModal").classList.add("open");$("detailModal").setAttribute("aria-hidden","false");}
  function closeDetail(){$("detailModal").classList.remove("open");$("detailModal").setAttribute("aria-hidden","true");}
  function openPlayer(m,url=""){state.sourceAnime=m;$("playerTitle").textContent=titleOf(m);$("sourceUrl").value=url;$("playerStatus").textContent="";$("playerModal").classList.add("open");$("playerModal").setAttribute("aria-hidden","false");if(url)loadSource();}
  function closePlayer(){if(state.player){state.player.destroy();state.player=null;}const v=$("videoPlayer");v.pause();v.removeAttribute("src");v.load();$("playerModal").classList.remove("open");$("playerModal").setAttribute("aria-hidden","true");}
  function loadSource(){const url=$("sourceUrl").value.trim();if(!/^https?:\/\//i.test(url)){ $("playerStatus").textContent=t("badUrl");return;}const v=$("videoPlayer");if(state.player){state.player.destroy();state.player=null;}v.pause();v.removeAttribute("src");v.load();if(/\.m3u8($|\?)/i.test(url)&&window.Hls&&Hls.isSupported()){state.player=new Hls();state.player.loadSource(url);state.player.attachMedia(v);state.player.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)$("playerStatus").textContent="Playback error: "+data.type;});}else{v.src=url;}v.play().catch(()=>{});$("playerStatus").textContent=t("loaded");}
  function setLanguage(){state.lang=state.lang==="zh"?"en":"zh";localStorage.setItem("xy-lang",state.lang);document.documentElement.lang=state.lang==="zh"?"zh-CN":"en";document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(copy[state.lang][key])el.textContent=copy[state.lang][key];});$("searchInput").placeholder=t("searchPlaceholder");$("langBtn").textContent=state.lang==="zh"?"EN":"中文";$("favoriteBtn").textContent=state.current?(isSaved(state.current.id)?t("removeFavorite"):t("addFavorite")):t("addFavorite");renderLibrary();addHistoryDummy();}
  function addHistoryDummy(){renderGrid("historyGrid",history(),"");}
  function toast(msg){const n=$("toast");n.textContent=msg;n.classList.add("show");setTimeout(()=>n.classList.remove("show"),1900);}
  $("searchForm").addEventListener("submit",e=>{e.preventDefault();searchAnime($("searchInput").value);});
  $("langBtn").addEventListener("click",setLanguage);$("menuBtn").addEventListener("click",()=>document.querySelector(".main-nav")?.classList.toggle("show"));
  document.querySelectorAll(".main-nav a").forEach(a=>a.addEventListener("click",()=>document.querySelector(".main-nav")?.classList.remove("show")));
  const seasonButtons=[...document.querySelectorAll("#seasonTabs [data-season]")];
  seasonButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.classList.contains("active"))));
  $("seasonTabs").addEventListener("click",e=>{const b=e.target.closest("[data-season]");if(!b)return;seasonButtons.forEach(x=>{const active=x===b;x.classList.toggle("active",active);x.setAttribute("aria-pressed",String(active));});loadFeatured(b.dataset.season);});
  $("closeModal").onclick=closeDetail;$("detailModal").addEventListener("click",e=>{if(e.target===$("detailModal"))closeDetail();});
  $("favoriteBtn").onclick=()=>{if(!state.current)return;toggleSaved(state.current);$("favoriteBtn").textContent=isSaved(state.current.id)?t("removeFavorite"):t("addFavorite");renderLibrary();toast(isSaved(state.current.id)?t("saved"):t("unsaved"));};
  $("openPlayer").onclick=()=>{if(state.current){closeDetail();openPlayer(state.current);}};
  $("closePlayer").onclick=closePlayer;$("loadSource").onclick=loadSource;
  $("year").textContent=new Date().getFullYear();$("searchInput").placeholder=t("searchPlaceholder");$("langBtn").textContent=state.lang==="zh"?"EN":"中文";
  if(state.lang==="en")setLanguage();
  renderLibrary();addHistoryDummy();loadFeatured("TRENDING");loadRanking();
})();