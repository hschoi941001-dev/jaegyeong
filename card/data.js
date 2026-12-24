// 게임 내용표: 등급, 카드, 특성, 아이템, 사건, 목표. 인물은 heroes.js, 적은 foes.js, 이야기는 story.js. 규칙은 engine.js, 저장은 meta.js.
const GRADE = ['일반','고급','희귀','영웅','전설'];

/* 카드 = 단원. g 등급, st 층(0~2 세무, 3~5 재무, 6~8 원가. foes.js의 STAGES). all 살아 있는 적 모두에게. 과목마다 등급·종류·기력 구성이 비슷함 */
const CARDS = {
  jose:    {name:'세법의 원칙', st:0, g:0, slip:'def', cost:1, block:6, cut:3},
  gigan:   {name:'기간과 기한', st:0, g:0, slip:'def', cost:1, block:9},
  saeop:   {name:'사업연도', st:0, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  ikgeum:  {name:'익금', st:0, g:0, slip:'atk', cost:1, dmg:9},
  songeum: {name:'손금', st:0, g:0, slip:'atk', cost:1, dmg:6, block:4},
  gasan:   {name:'가산세와 수정신고', st:0, g:1, slip:'atk', cost:1, dmg:8, grudge:6},
  jaego:   {name:'귀속시기와 재고', st:0, g:1, slip:'def', cost:1, block:7, draw:1},
  sanggak: {name:'감가상각', st:0, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  gibu:    {name:'기부금', st:0, g:1, slip:'def', cost:1, block:5, heal:4},
  jeopdae: {name:'기업업무\u200b추진비', st:0, g:1, slip:'atk', cost:2, dmg:15, all:1},
  ija:     {name:'지급이자', st:0, g:1, slip:'atk', cost:1, dmg:5, times:2},
  cheobun: {name:'소득처분', st:0, g:2, slip:'skill', cost:1, draw:2, charge:1},
  daeson:  {name:'충당금과 준비금', st:0, g:2, slip:'def', cost:2, block:17, heal:5},
  budang:  {name:'부당행위​계산', st:0, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  beopin:  {name:'법인세 신고', st:0, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  saeopso: {name:'사업소득', st:1, g:0, slip:'atk', cost:1, dmg:9},
  geunro:  {name:'근로소득', st:1, g:0, slip:'atk', cost:1, dmg:7, block:3},
  woncheon:{name:'원천징수와 신고', st:1, g:0, slip:'def', cost:1, block:6, cut:3},
  gita:    {name:'기타소득', st:1, g:1, slip:'skill', cost:1, draw:1, energy:1, block:5},
  gongje:  {name:'소득·​세액공제', st:1, g:2, slip:'def', cost:1, block:7, cut:5},
  geumyung:{name:'금융소득', st:1, g:3, slip:'atk', cost:2, dmg:13, over:7, all:1},
  yangdo:  {name:'양도소득', st:1, g:4, slip:'atk', cost:2, dmg:19, block:12},
  napse:   {name:'납세의무자', st:2, g:0, slip:'atk', cost:1, dmg:9},
  gonggeup:{name:'재화의 공급', st:2, g:0, slip:'atk', cost:1, dmg:6, block:4},
  gwase:   {name:'과세기간과 사업장', st:2, g:0, slip:'def', cost:1, block:9},
  sigi:    {name:'공급시기', st:2, g:1, slip:'atk', cost:1, dmg:7, draw:1},
  gyesan:  {name:'세금계산서', st:2, g:2, slip:'skill', cost:1, block:7, draw:1, charge:1},
  myeonse: {name:'면세와 영세율', st:2, g:3, slip:'def', cost:1, block:10, heal:4},
  buga:    {name:'부가가치세 계산', st:2, g:4, slip:'atk', cost:2, dmg:12, block:12, heal:4, all:1},

  f_con: {name:'개념체계', st:3, g:0, slip:'def', cost:1, block:6, cut:3},
  f_pre: {name:'재무제표 표시', st:3, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  f_inv: {name:'재고자산', st:3, g:0, slip:'atk', cost:1, dmg:9},
  f_ppe: {name:'유형자산 취득', st:3, g:0, slip:'atk', cost:1, dmg:6, block:4},
  f_ivp: {name:'투자부동산', st:3, g:0, slip:'def', cost:1, block:9},
  f_dep: {name:'감가상각과 처분', st:3, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  f_int: {name:'무형자산', st:3, g:1, slip:'atk', cost:2, dmg:15, all:1},
  f_note:{name:'공시와 중간보고', st:3, g:2, slip:'def', cost:1, block:7, cut:5},
  f_rvl: {name:'재평가와 손상', st:3, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  f_inl: {name:'재고 평가와 감모', st:3, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  f_fin: {name:'금융자산', st:4, g:0, slip:'atk', cost:1, dmg:9},
  f_bnd: {name:'사채', st:4, g:0, slip:'atk', cost:1, dmg:7, block:3},
  f_prv: {name:'충당부채', st:4, g:0, slip:'def', cost:1, block:9},
  f_ecl: {name:'금융자산 손상', st:4, g:1, slip:'atk', cost:1, dmg:8, grudge:6},
  f_rev: {name:'수익인식', st:4, g:1, slip:'atk', cost:1, dmg:5, times:2},
  f_eqt: {name:'자본과 잉여금', st:4, g:1, slip:'def', cost:1, block:5, heal:4},
  f_spc: {name:'특수한 수익', st:4, g:2, slip:'skill', cost:1, block:7, draw:1, charge:1},
  f_cvt: {name:'복합\u200b금융상품', st:4, g:3, slip:'atk', cost:2, dmg:13, over:7, all:1},
  f_cst: {name:'건설계약', st:4, g:4, slip:'atk', cost:2, dmg:19, block:12},
  f_emp: {name:'종업원급여', st:5, g:0, slip:'atk', cost:1, dmg:6, block:4},
  f_eps: {name:'주당이익', st:5, g:0, slip:'atk', cost:1, dmg:9},
  f_lse: {name:'리스', st:5, g:0, slip:'def', cost:1, block:6, cut:3},
  f_sbp: {name:'주식기준\u200b보상', st:5, g:1, slip:'skill', cost:1, draw:1, energy:1, block:5},
  f_chg: {name:'회계변경과 오류', st:5, g:1, slip:'def', cost:1, block:7, draw:1},
  f_fxr: {name:'환율변동', st:5, g:1, slip:'atk', cost:1, dmg:7, draw:1},
  f_dtx: {name:'이연법인세', st:5, g:2, slip:'skill', cost:1, draw:2, charge:1},
  f_eqm: {name:'지분법', st:5, g:2, slip:'def', cost:2, block:17, heal:5},
  f_drv: {name:'파생상품', st:5, g:3, slip:'def', cost:1, block:10, heal:4},
  f_cfs: {name:'현금흐름표', st:5, g:4, slip:'atk', cost:2, dmg:12, block:12, heal:4, all:1},

  c_con: {name:'원가의 분류', st:6, g:0, slip:'def', cost:1, block:6, cut:3},
  c_flw: {name:'원가의 흐름', st:6, g:2, slip:'atk', cost:2, dmg:16, all:1},
  c_job: {name:'개별원가', st:6, g:0, slip:'atk', cost:1, dmg:9},
  c_prc: {name:'종합원가', st:6, g:0, slip:'atk', cost:1, dmg:6, block:4},
  c_eqv: {name:'완성품\u200b환산량', st:6, g:1, slip:'def', cost:1, block:7, draw:1},
  c_alc: {name:'부문원가 배분', st:6, g:0, slip:'skill', cost:1, draw:1, energy:1, block:4},
  c_jnt: {name:'결합원가', st:6, g:3, slip:'atk', cost:2, dmg:12, times:2},
  c_abc: {name:'활동기준\u200b원가', st:6, g:4, slip:'atk', cost:2, dmg:24, finish:12},
  c_std: {name:'표준원가', st:7, g:0, slip:'def', cost:1, block:9},
  c_dmv: {name:'재료비와 노무비 차이', st:7, g:0, slip:'atk', cost:1, dmg:9},
  c_var: {name:'변동원가', st:7, g:2, slip:'def', cost:2, block:17, heal:5},
  c_ohv: {name:'제조간접비 차이', st:7, g:1, slip:'atk', cost:1, dmg:5, burn:3},
  c_est: {name:'원가추정', st:7, g:1, slip:'skill', cost:1, draw:1, energy:1, block:5},
  c_abs: {name:'전부원가', st:7, g:0, slip:'atk', cost:1, dmg:7, block:3},
  c_cvp: {name:'손익분기점', st:7, g:3, slip:'atk', cost:2, dmg:13, over:7, all:1},
  c_mos: {name:'안전한계', st:7, g:4, slip:'atk', cost:2, dmg:19, block:12},
  c_bud: {name:'예산', st:8, g:2, slip:'skill', cost:1, draw:2, charge:1},
  c_rsp: {name:'책임회계', st:8, g:0, slip:'atk', cost:1, dmg:6, block:4},
  c_sls: {name:'판매부문 성과', st:8, g:0, slip:'atk', cost:1, dmg:9},
  c_roi: {name:'투자수익률', st:8, g:1, slip:'atk', cost:1, dmg:5, times:2},
  c_cap: {name:'자본예산', st:8, g:1, slip:'def', cost:1, block:5, heal:4},
  c_dec: {name:'단기 의사결정', st:8, g:0, slip:'def', cost:1, block:6, cut:3},
  c_trp: {name:'대체가격', st:8, g:2, slip:'def', cost:1, block:7, cut:5},
  c_npv: {name:'순현재가치', st:8, g:3, slip:'atk', cost:2, dmg:19, pierce:1, cut:4},
  c_new: {name:'전략적 원가관리', st:8, g:4, slip:'atk', cost:2, dmg:12, block:12, heal:4, all:1}
};

/* 선택 특성. 인물마다 2칸(2레벨, 6레벨). k 갈래, need 얻는 법 [할 일, 목표, 값]. need가 없으면 처음부터 열림 */
const TRAIT_LV = [2,6], TRAIT_KIND = {atk:'공격', def:'방어', run:'운영'};
const TRAITS = {
  opener:  {name:'선수 치기', k:'atk', text:'턴마다 첫 카드를 맡으면 위력 60% 증가'},
  streak:  {name:'승부욕', k:'atk', text:'2문제 이상 연속으로 맞히는 동안 위력 50% 증가', need:['한 판에서 5문제 연속 정답',5,m => m.st.best]},
  closer:  {name:'뒷심', k:'atk', text:'적 체력이 절반 이하이면 위력 45% 증가', need:['전투 10번 승리',10,m => m.st.win]},
  heavy:   {name:'뚝심', k:'atk', text:'기력 2 카드 위력 60% 증가', need:['기력 2 카드 15번 발동',15,m => m.st.heavy]},
  handy:   {name:'손계산', k:'atk', text:'숫자를 직접 입력해 맞히면 위력 45% 증가', need:['숫자 직접 입력 10번 성공',10,m => m.st.typed]},
  sharp:   {name:'눈썰미', k:'atk', text:'치명타 배율 0.7 증가', need:['거짓인 부분 10번 찾기',10,m => m.st.crit]},
  grit:    {name:'오기', k:'atk', text:'우리 체력이 절반 이하이면 위력 50% 증가', need:['지하로 3번 내려가기',3,m => m.st.runs]},
  payback: {name:'설욕', k:'atk', text:'틀렸던 문제 위력 60% 증가', need:['틀렸던 문제 8개 다시 맞히기',8,m => m.st.redo]},
  brawl:   {name:'난전 체질', k:'atk', text:'위력 15% 증가. 적이 둘 이상이면 40% 증가', need:['여러 적과 싸워 5번 승리',5,m => m.st.multi]},
  mopup:   {name:'마무리', k:'atk', text:'적이 쓰러질 때마다 위력 5% 증가, 최대 50%. 판이 끝날 때까지 유지', need:['적 30마리 처리',30,m => m.kills()]},
  tidy:    {name:'정리벽', k:'def', text:'전투를 시작할 때 방어 5'},
  tough:   {name:'강골', k:'def', text:'최대 체력 4 증가', need:['전투 5번 승리',5,m => m.st.win]},
  steady:  {name:'침착함', k:'def', text:'공격 카드를 맞히면 방어 2', need:['적의 공격 10번 완전히 막기',10,m => m.st.wall]},
  guardian:{name:'든든함', k:'def', text:'방어 카드 위력 50% 증가', need:['방어 카드 30번 발동',30,m => m.st.defs]},
  nurse:   {name:'회복력', k:'def', text:'전투에서 이기면 체력 14 추가 회복', need:['정예 3번 처리',3,m => m.kills(f => f.elite)]},
  careful: {name:'신중함', k:'def', text:'틀리면 방어 2', need:['저주 10장 풀기',10,m => m.st.lift]},
  calm:    {name:'무던함', k:'def', text:'적의 공격 피해 1 감소', need:['문제 150개 맞히기',150,m => m.st.right]},
  last:    {name:'버티기', k:'def', text:'우리 체력이 절반 이하이면 적의 공격 피해 3 감소', need:['지하 3층 우두머리 처리',1,m => m.st.b2 || 0]},
  thrift:  {name:'알뜰함', k:'run', text:'얻는 잔돈 30% 증가'},
  early:   {name:'아침형', k:'run', text:'전투 첫 턴에 기력 1 추가', need:['누적 3일 출근',3,m => m.days]},
  ready:   {name:'준비성', k:'run', text:'기술 충전 3칸을 채우고 전투 시작', need:['기술 20번 쓰기',20,m => m.st.skill]},
  stamina: {name:'끈기', k:'run', text:'위력 5% 증가. 지쳐도 위력이 줄지 않음', need:['동료 한 명 4레벨',4,m => m.topLv()]},
  refund:  {name:'재활용', k:'run', text:'틀리면 기력 1을 돌려받음, 전투마다 한 번', need:['서로 다른 문항 80개 맞히기',80,m => m.seen()]},
  helper:  {name:'챙겨 주기', k:'run', text:'맞히면 다른 두 사람의 기술 충전 1칸 추가, 턴마다 한 번', need:['판 목표 6개 달성',6,m => m.st.goal]},
  curious: {name:'호기심', k:'run', text:'처음 맞히는 문항마다 잔돈 5', need:['카드 별 5개',5,m => m.starSum()]},
  memo:    {name:'메모광', k:'run', text:'얻는 경험치 20% 증가', need:['쪽지 3장 모으기',3,m => m.notes.length]}
};

/* 장비. 무기는 인물 전용, 장신구는 공용 */
const ACCS = {
  badge: {name:'사원증', text:v => `최대 체력 ${v} 증가`, v:[2,4,6,9,13], k:'hp'},
  sleeve:{name:'토시', text:v => `전투를 시작할 때 방어 ${v}`, v:[2,3,5,7,10], k:'guard'},
  lens:  {name:'외알 안경', text:v => `치명타 배율 ${v} 증가`, v:[.05,.1,.15,.2,.3], k:'crit'},
  inkpad:{name:'인주통', text:v => `공격 카드 피해 ${v} 증가`, v:[1,1,2,3,4], k:'flat'},
  plug:  {name:'귀마개', text:v => `저주 피해 ${v} 감소`, v:[1,1,2,2,3], k:'curse'},
  watch: {name:'손목시계', text:v => `기술 충전 ${v}칸을 채우고 시작`, v:[1,1,2,2,3], k:'charge'},
  purse: {name:'동전지갑', text:v => `얻는 잔돈 ${v}% 증가`, v:[8,14,20,30,45], k:'coin'},
  memo:  {name:'낡은 수첩', text:v => `얻는 경험치 ${v}% 증가`, v:[6,10,15,22,35], k:'xp'}
};
const WPOW = [.04,.08,.12,.17,.24];
const AFFIX = {
  pow:  {text:'위력 5% 추가 증가', g:2}, crit:{text:'치명타 배율 0.1 추가 증가', g:2}, hp:{text:'최대 체력 4 추가 증가', g:2}, guard:{text:'전투를 시작할 때 방어 3 추가', g:2},
  leech:{text:'맞힐 때마다 체력 1 회복', g:3}, draw:{text:'첫 턴에 카드 1장 더 뽑기', g:3}, fresh:{text:'지치지 않음', g:4}
};
const SUPPLY = {
  coffee:  {name:'종이컵 커피', g:0, text:'기력 2 회복', price:22},
  postit:  {name:'포스트잇', g:0, text:'다음 문제에서 틀린 보기 2개 제거. 계산 문제는 첫걸음 공개', price:26},
  envelope:{name:'보안 봉투', g:0, text:'방어 12', price:20},
  vita:    {name:'비타민 음료', g:1, text:'체력 12 회복', price:30},
  tape:    {name:'수정테이프', g:1, text:'저주를 모두 제거', price:28},
  slip:    {name:'초과근무 신청서', g:1, text:'카드 3장 뽑기', price:30},
  lunch:   {name:'야근 도시락', g:2, text:'체력 24 회복', price:48}
};
const RELICS = {
  bundle: {name:'세금계산서 묶음', g:0, text:'전투를 시작할 때 방어 8'},
  stamp:  {name:'결재 도장', g:0, text:'치명타를 내면 체력 2 회복'},
  clip:   {name:'녹슨 클립', g:0, text:'전투마다 첫 공격 피해 8 증가'},
  mug:    {name:'이 빠진 머그잔', g:0, text:'전투에서 이기면 체력 5 추가 회복'},
  carry:  {name:'이월결손금', g:1, text:'전투마다 첫 오답에는 저주가 생기지 않음'},
  calc:   {name:'손때 묻은 계산기', g:1, text:'숫자를 직접 입력해 맞히면 방어 6'},
  fan:    {name:'고장 난 선풍기', g:1, text:'적의 첫 공격 피해 8 감소'},
  safe:   {name:'작은 금고', g:1, text:'얻는 잔돈 30% 증가'},
  lamp:   {name:'꺼지지 않는 스탠드', g:2, text:'전투 첫 턴에 카드 2장 더 뽑기'},
  key:    {name:'문서고 열쇠', g:2, text:'카드 보상 선택지 1장 추가'},
  ribbon: {name:'붉은 리본', g:2, text:'3문제 연속으로 맞힐 때마다 기력 1 회복'},
  shredder:{name:'문서 세단기', g:3, text:'저주를 풀면 적에게 피해 14'},
  clock:  {name:'멈춘 시계', g:3, text:'전투마다 적의 첫 차례를 건너뜀'},
  seal:   {name:'대표 직인', g:4, text:'치명타 배율 0.5 증가'},
  ledger: {name:'백지 장부', g:4, text:'턴마다 첫 카드에 드는 기력 1 감소'}
};

/* 사건. do는 engine.js의 eventDo가 처리. need는 고를 수 있는 조건 */
const EVENTS = {
  safe:   {name:'잠긴 금고', text:'먼지 쌓인 금고에 문제가 새겨져 있다. 맞히면 열리고, 틀리면 바늘이 튀어나온다.', opts:[{t:'문제를 풀어 본다', d:'맞히면 장비, 틀리면 체력 8 감소', quiz:1, ok:'gear', no:'hurt8'},{t:'그냥 지나간다', d:'아무 일도 없음', do:'none'}]},
  voice:  {name:'서가 사이의 목소리', text:'누군가 조문을 거꾸로 읽고 있다. 바로잡아 달라는 것 같다.', opts:[{t:'바로잡아 준다', d:'맞히면 유물, 틀리면 저주 카드 1장', quiz:1, ok:'relic', no:'curse'},{t:'귀를 막는다', d:'체력 4 회복', do:'heal4'}]},
  desk:   {name:'주인 없는 책상', text:'식은 커피와 켜진 스탠드. 의자는 아직 따뜻하다.', opts:[{t:'서랍을 연다', d:'쪽지 1장', do:'note'},{t:'커피를 마신다', d:'체력 12 회복', do:'heal12'},{t:'잔돈을 챙긴다', d:'잔돈 35', do:'coin35'}]},
  copier: {name:'혼자 도는 복사기', text:'종이가 없는데 계속 무언가를 뱉어 낸다.', opts:[{t:'카드를 복사한다', d:'무작위 카드 1장 복제, 체력 5 감소', do:'copy'},{t:'카드를 파쇄한다', d:'고른 카드 1장 제거', do:'remove'},{t:'전원 코드를 뽑는다', d:'소모품 1개', do:'supply'}]},
  stairs: {name:'무너진 계단', text:'건너편에 상자가 보인다. 발밑이 비어 있다.', opts:[{t:'뛰어넘는다', d:'체력 7 감소, 장비 1개', do:'jump'},{t:'돌아간다', d:'카드 1장 강화', do:'up'}]},
  trader: {name:'거래하는 그림자', text:'그림자가 손을 내민다. 체온을 조금 달라고 한다.', opts:[{t:'건네준다', d:'최대 체력 5 감소, 유물 1개', do:'deal'},{t:'잔돈으로 흥정한다', d:'잔돈 40 감소, 유물 1개', do:'buyrelic', need:s => s.coin >= 40},{t:'거절한다', d:'아무 일도 없음', do:'none'}]},
  window: {name:'닫힌 민원 창구', text:'번호판이 저절로 넘어간다. 내 번호가 불렸다.', opts:[{t:'질문에 답한다', d:'맞히면 잔돈 60, 틀리면 잔돈 절반', quiz:1, ok:'coin60', no:'halfcoin'},{t:'번호표를 버린다', d:'아무 일도 없음', do:'none'}]},
  mirror: {name:'결재란의 거울', text:'결재란에 내 얼굴이 비친다. 서명은 이미 되어 있다.', opts:[{t:'서명을 들여다본다', d:'쪽지 1장, 저주 카드 1장', do:'mirror'},{t:'거울을 덮는다', d:'체력 6 회복', do:'heal6'}]}
};

/* 사무실 가구. 3단계까지 */
const OFFICE = {
  machine:{name:'커피머신', cost:[60,160,360], text:l => `판을 시작할 때 종이컵 커피 ${l}개`},
  plant:  {name:'화분', cost:[60,160,360], text:l => `최대 체력 ${l * 3} 증가`},
  lamp:   {name:'스탠드', cost:[50,140,320], text:l => `얻는 경험치 ${l * 8}% 증가`},
  cabinet:{name:'철제 캐비닛', cost:[90,240,480], text:l => `소모품 칸 ${3 + l}개`},
  board:  {name:'게시판', cost:[80,200,420], text:l => `일일 의뢰 보상 ${l * 25}% 증가`},
  shelf:  {name:'책장', cost:[80,200,420], text:l => `판을 시작할 때 잔돈 ${l * 20}`},
  bed:    {name:'간이침대', cost:[70,180,380], text:l => `전투에서 이기면 체력 ${l * 2} 추가 회복`}
};

/* 업적: [이름, 설명, 목표, 값, 잉크, 과목]. 과목을 적으면 그 과목 문항이 있을 때만 보임 */
const ACHV = {
  first: ['첫 승인','문제 1개 맞히기',1,m => m.st.right,10],
  r100:  ['손에 익은 도장','문제 100개 맞히기',100,m => m.st.right,40],
  r500:  ['마감의 달인','문제 500개 맞히기',500,m => m.st.right,150],
  q60:   ['서고의 반의반','서로 다른 세무 문항 60개 맞히기',60,m => m.seen(0),40],
  q120:  ['서고의 절반','서로 다른 세무 문항 120개 맞히기',120,m => m.seen(0),80],
  q220:  ['세무 완독','서로 다른 세무 문항 220개 맞히기',220,m => m.seen(0),250],
  crit30:['거짓 사냥꾼','치명타 30번',30,m => m.st.crit,50],
  crit150:['거짓의 천적','치명타 150번',150,m => m.st.crit,150],
  typed20:['맨손 계산','숫자 직접 입력 20번 성공',20,m => m.st.typed,50],
  typed80:['인간 계산기','숫자 직접 입력 80번 성공',80,m => m.st.typed,150],
  redo15:['빚 갚기','틀렸던 문제 15개 다시 맞히기',15,m => m.st.redo,50],
  redo60:['빚 없는 사람','틀렸던 문제 60개 다시 맞히기',60,m => m.st.redo,150],
  curse20:['해주사','저주 20장 풀기',20,m => m.st.lift,60],
  streak8:['막힘없이','한 판에서 8문제 연속 정답',8,m => m.st.best,60],
  s1:    ['지하 1층 정리','압수 상자 처리',1,m => m.st.b0 || 0,60],
  s2:    ['지하 2층 정리','붉은 고지서 처리',1,m => m.st.b1 || 0,80],
  s3:    ['세무 서고 정리','가산세 덩어리 처리',1,m => m.st.b2 || 0,120],
  hard:  ['결산을 넘긴 밤','결산 난이도 1번 완주',1,m => m.st.hard || 0,120],
  hell:  ['세무조사 무혐의','세무조사 난이도 1번 완주',1,m => m.st.hell || 0,250],
  star10:['되새김','카드 별 10개',10,m => m.starSum(),60],
  star40:['몸에 밴 조문','카드 별 40개',40,m => m.starSum(),200],
  epic:  ['보랏빛 수집품','영웅 등급 이상 장비 1개',1,m => m.st.epic || 0,60],
  legend:['전설을 쥔 손','전설 등급 장비 1개',1,m => m.st.legend || 0,150],
  hero5: ['믿을 만한 동료','동료 한 명 5레벨',5,m => m.topLv(),50],
  hero10:['문서고의 전설','동료 한 명 10레벨',10,m => m.topLv(),200],
  note12:['사라진 팀장의 행방','쪽지 12장 모으기',12,m => m.notes.length,150],
  day7:  ['일주일의 발자국','누적 7일 출근',7,m => m.days,80],
  multi20:['한꺼번에 덤벼도','여러 적과 싸워 20번 승리',20,m => m.st.multi,60],
  kill100:['지하 대청소','적 100마리 처리',100,m => m.kills(),80],
  fa120: ['장부의 절반','서로 다른 재무 문항 120개 맞히기',120,m => m.seen(1),80,1],
  fa220: ['재무 완독','서로 다른 재무 문항 220개 맞히기',220,m => m.seen(1),250,1],
  s4:    ['지하 4층 정리','부푼 자산 처리',1,m => m.st.b3 || 0,60,1],
  s5:    ['지하 5층 정리','차변과 대변 처리',1,m => m.st.b4 || 0,80,1],
  s6:    ['장부의 층 정리','지배기업 처리',1,m => m.st.b5 || 0,120,1],
  cm120: ['공장의 절반','서로 다른 원가 문항 120개 맞히기',120,m => m.seen(2),80,2],
  cm220: ['원가 완독','서로 다른 원가 문항 220개 맞히기',220,m => m.seen(2),250,2],
  s7:    ['지하 7층 정리','멈추지 않는 컨베이어 처리',1,m => m.st.b6 || 0,60,2],
  s8:    ['지하 8층 정리','기울어진 손익분기점 처리',1,m => m.st.b7 || 0,80,2],
  s9:    ['마감을 넘긴 사람','마감 처리',1,m => m.st.b8 || 0,150,2],
  note36:['끝까지 읽은 사람','쪽지 36장 모으기',36,m => m.notes.length,250,2]
};
/* 단계 목표. 과목마다 앞에서부터 하나씩. [이름, 할 일, 목표, 값, 보상]. 보상은 잉크나 장비 등급. 순서를 바꾸면 저장된 진도가 어긋남 */
const PASS = .7;                                                     // 재경관리사 과목별 합격선 70점
const GOALS = [
  ['첫 도장','문제 10개 맞히기',10,m => m.st.right,{ink:20}],
  ['몸풀기','전투 3번 승리',3,m => m.st.win,{ink:20}],
  ['나만의 색','동료에게 선택 특성 달기',1,m => m.worn(),{ink:30}],
  ['지하 1층 마감','압수 상자 처리',1,m => m.st.b0 || 0,{gear:1}],
  ['새 얼굴','새로 합류한 동료와 전투 3번 승리',3,m => m.st.newbie,{ink:40}],
  ['되새김','카드 별 6개 모으기',6,m => m.starSum(),{ink:50}],
  ['합격선의 절반','84문항 맞히기',84,m => m.ok(0),{gear:2}],
  ['지하 2층 마감','붉은 고지서 처리',1,m => m.st.b1 || 0,{gear:2}],
  ['손발이 맞는 팀','조합 특성을 켜고 우두머리 처리',1,m => m.st.combo,{ink:80}],
  ['한 판 한 판','판 목표 12개 달성',12,m => m.st.goal,{ink:80}],
  ['한 단계 위로','동료 한 명을 희귀 등급으로 승급',2,m => m.topG(),{ink:100}],
  ['지하 3층 마감','가산세 덩어리 처리',1,m => m.st.b2 || 0,{gear:3}],
  ['결산의 밤','결산 난이도 완주',1,m => m.st.hard || 0,{ink:150}],
  ['세무 합격선','168문항 맞히기(전체의 70%)',168,m => m.ok(0),{gear:3}],
  ['무혐의','세무조사 난이도 완주',1,m => m.st.hell || 0,{gear:3}],
  ['세무 만점','240문항 모두 맞히기',240,m => m.ok(0),{gear:4}]
];
const GOALS_FA = [
  ['낯선 장부','재무 문항 10개 맞히기',10,m => m.seen(1),{ink:30}],
  ['지하 4층 마감','부푼 자산 처리',1,m => m.st.b3 || 0,{gear:1}],
  ['재무 합격선의 절반','재무 84문항 맞히기',84,m => m.ok(1),{gear:2}],
  ['지하 5층 마감','차변과 대변 처리',1,m => m.st.b4 || 0,{gear:2}],
  ['지하 6층 마감','지배기업 처리',1,m => m.st.b5 || 0,{gear:3}],
  ['장부의 결산','재무 층에서 결산 난이도 완주',1,m => m.hard(1),{ink:150}],
  ['재무 합격선','재무 168문항 맞히기(전체의 70%)',168,m => m.ok(1),{gear:3}],
  ['재무 만점','재무 240문항 모두 맞히기',240,m => m.ok(1),{gear:4}]
], GOALS_CM = [
  ['기름 묻은 손','원가 문항 10개 맞히기',10,m => m.seen(2),{ink:30}],
  ['지하 7층 마감','멈추지 않는 컨베이어 처리',1,m => m.st.b6 || 0,{gear:1}],
  ['원가 합격선의 절반','원가 84문항 맞히기',84,m => m.ok(2),{gear:2}],
  ['지하 8층 마감','기울어진 손익분기점 처리',1,m => m.st.b7 || 0,{gear:2}],
  ['지하 9층 마감','마감 처리',1,m => m.st.b8 || 0,{gear:3}],
  ['공장의 결산','원가 층에서 결산 난이도 완주',1,m => m.hard(2),{ink:150}],
  ['원가 합격선','원가 168문항 맞히기(전체의 70%)',168,m => m.ok(2),{gear:3}],
  ['원가 만점','원가 240문항 모두 맞히기',240,m => m.ok(2),{gear:4}]
];
/* 판 목표. 판마다 3개. s 짧은 이름, v 지금 값, when 뽑을 조건(남은 오답 wrong, 아직 못 맞힌 문항 left) */
const RUNGOALS = {
  typed: {s:'직접 입력', text:'숫자 직접 입력 4번 성공', n:4, v:S => S.stats.typed},
  crit:  {s:'거짓 찾기', text:'거짓인 부분 5번 찾기', n:5, v:S => S.stats.crit},
  streak:{s:'연속 정답', text:'6문제 연속 정답', n:6, v:S => S.stats.best},
  spec:  {s:'특기', text:'특기에 맞는 문제 16개 맞히기', n:16, v:S => S.stats.spec || 0},
  skill: {s:'기술', text:'기술 12번 쓰기', n:12, v:S => S.stats.skill || 0},
  wall:  {s:'전부 막기', text:'적의 공격 2번 완전히 막기', n:2, v:S => S.stats.wall || 0},
  heavy: {s:'기력 2 카드', text:'기력 2 카드 3번 발동', n:3, v:S => S.stats.heavy || 0},
  fast:  {s:'빠른 승리', text:'4턴 안에 전투 승리 2번', n:2, v:S => S.stats.fast || 0},
  elite: {s:'정예', text:'정예 1번 처리', n:1, v:S => S.stats.elite || 0},
  trio:  {s:'고른 활약', text:'세 사람 모두 7문제 이상 맞히기', n:7, v:S => Math.min(...S.party.map(h => S.stats.by?.[h] || 0))},
  top:   {s:'큰 한 방', text:'한 번에 피해 40 이상', n:40, v:S => S.stats.top || 0},
  sound: {s:'여유 있는 승리', text:'체력 절반 이상으로 우두머리 처리', n:1, v:S => S.stats.sound || 0},
  many:  {s:'여럿 상대', text:'둘 이상의 적과 싸워 승리', n:1, v:S => S.stats.many || 0},
  redo:  {s:'설욕', text:'틀렸던 문제 7개 맞히기', n:7, v:S => S.stats.redo || 0, when:c => c.wrong >= 10},
  fresh: {s:'새 문항', text:'처음 맞히는 문항 20개', n:20, v:S => S.stats.fresh || 0, when:c => c.left >= 80}
};
/* 일일 의뢰: [설명, 목표, 집계 이름] */
const DAILY = [['문제 15개 맞히기',15,'right'],['거짓인 부분 5번 찾기',5,'crit'],['숫자 직접 입력 3번 성공',3,'typed'],['처음 보는 문항 8개 맞히기',8,'fresh'],['틀렸던 문제 2개 다시 맞히기',2,'redo'],['전투 3번 승리',3,'win'],['정예나 우두머리 1번 처리',1,'big'],['저주 2장 풀기',2,'lift'],['기술 4번 쓰기',4,'skill']];
/* 단원마다 이어지는 학습 앱 요약노트. 번호는 data/notes-*.json의 r, 짝은 data/parts/card/notemap.py로 점검 */
const SUMS = {101:'재무회계 개념체계·재무제표 표시', 102:'현금및현금성자산·매출채권', 103:'재고자산', 104:'유형자산 취득·감가상각', 105:'유형자산 재평가·손상·처분', 106:'무형자산·투자부동산', 107:'금융자산', 108:'금융부채·사채', 109:'충당부채·우발부채', 110:'자본', 111:'수익인식', 112:'수익인식 특수거래', 113:'종업원급여·주식기준보상', 114:'법인세회계', 115:'회계변경·오류수정', 116:'주당이익', 117:'리스', 118:'현금흐름표', 119:'보고기간후사건·특수관계자·중간재무보고', 120:'관계기업투자·지분법', 121:'환율변동효과', 122:'파생상품·위험회피회계', 201:'조세총론·국세기본법', 202:'법인세 총설·세무조정·소득처분', 203:'익금·익금불산입', 204:'손금·손금불산입', 205:'손익귀속시기·자산부채 평가', 206:'감가상각비 세무조정', 207:'기업업무추진비·기부금', 208:'지급이자 손금불산입·대손금·대손충당금·퇴직급여충당금', 209:'부당행위계산부인·준비금', 210:'과세표준·산출세액·세액공제감면·최저한세·신고납부', 211:'소득세 총설·금융소득', 212:'사업·근로·연금·기타소득', 213:'종합소득공제·세액계산·원천징수·신고', 214:'부가가치세 총설·과세거래·공급시기', 215:'영세율·면세·과세표준', 216:'매입세액공제·세금계산서·신고납부·간이과세', 217:'양도소득·퇴직소득', 301:'원가의 개념과 분류', 302:'원가흐름·제조원가명세서', 303:'원가배분·보조부문원가 배분', 304:'개별원가계산', 305:'활동기준원가계산', 306:'종합원가계산', 307:'결합원가계산', 308:'표준원가계산·원가차이분석', 309:'변동원가·전부원가·초변동원가계산', 310:'원가추정·CVP 분석', 311:'관련원가와 단기 의사결정', 312:'자본예산', 313:'종합예산·책임회계', 314:'성과평가·대체가격·가격결정', 315:'전략적 원가관리'};
const SUM_OF = {jose:[201], gigan:[201], saeop:[202], ikgeum:[203], songeum:[204], gasan:[201], jaego:[205], sanggak:[206], gibu:[207], jeopdae:[207], ija:[208], cheobun:[202], daeson:[208, 209], budang:[209], beopin:[210], saeopso:[212, 211], geunro:[212], woncheon:[213], gita:[212], gongje:[213], geumyung:[211], yangdo:[217], napse:[214], gonggeup:[214], gwase:[214], sigi:[214], gyesan:[216], myeonse:[215], buga:[215, 216], f_con:[101], f_pre:[101], f_inv:[103], f_ppe:[104], f_ivp:[106], f_dep:[104, 105], f_int:[106], f_note:[119], f_rvl:[105], f_inl:[103], f_fin:[107, 102], f_bnd:[108], f_prv:[109], f_ecl:[107, 102], f_rev:[111], f_eqt:[110], f_spc:[112], f_cvt:[108], f_cst:[112, 111], f_emp:[113], f_eps:[116], f_lse:[117], f_sbp:[113], f_chg:[115], f_fxr:[121], f_dtx:[114], f_eqm:[120], f_drv:[122], f_cfs:[118], c_con:[301], c_flw:[302], c_job:[304], c_prc:[306], c_eqv:[306], c_alc:[303], c_jnt:[307], c_abc:[305], c_std:[308], c_dmv:[308], c_var:[309], c_ohv:[308], c_est:[310], c_abs:[309], c_cvp:[310], c_mos:[310], c_bud:[313], c_rsp:[313], c_sls:[313], c_roi:[314], c_cap:[312], c_dec:[311], c_trp:[314], c_npv:[312], c_new:[315]};
if (typeof module !== 'undefined') module.exports = {GRADE, CARDS, SUMS, SUM_OF, TRAIT_LV, TRAIT_KIND, TRAITS, ACCS, WPOW, AFFIX, SUPPLY, RELICS, EVENTS, OFFICE, ACHV, PASS, GOALS, GOALS_FA, GOALS_CM, RUNGOALS, DAILY, ...require('./heroes.js'), ...require('./foes.js'), ...require('./story.js')};
