// 적과 층. 규칙은 engine.js.
/* 적. moves는 차례대로 되풀이. 숫자는 층·칸·난이도에 따라 커짐.
   행동: atk 공격, times 횟수, guard 방어, grow 공격력 증가, tire 기력 감소, jam 카드 감소, curse 저주, drain 준 피해만큼 회복, steal 잔돈 훔침, call 부하 부름(못 부르면 or)
   적의 성질: bond 짝이 쓰러지면 공격력 증가, rise 한 번 다시 일어남 */
const FOES = {
  letter: {name:'독촉장', art:'letter', hp:30, moves:[{atk:9},{atk:7,guard:5},{atk:12}], lore:'기한을 넘긴 봉투는 스스로 입을 벌린다. 안에 적힌 날짜는 매일 하루씩 당겨진다.'},
  crate:  {name:'밀린 신고서', art:'crate', hp:36, moves:[{atk:8,guard:4},{tire:1},{atk:13}], lore:'아무도 열지 않은 상자에 석 달치 신고서가 들어갔다. 나온 것은 하나도 없다.'},
  mite:   {name:'이자 벌레', art:'mite', hp:26, moves:[{atk:5,times:2},{grow:2,atk:4},{atk:6,times:2}], lore:'하루에 0.022%씩 자란다. 잠든 사이에도 갉아먹는 소리가 난다.'},
  wraith: {name:'되살아난 오답', art:'wraith', hp:28, moves:[{atk:8},{curse:1,atk:4},{atk:11}], ghost:1, lore:'틀린 채로 넘어간 문제는 사라지지 않는다. 이름표에 내 글씨가 적혀 있다.'},
  clerk:  {name:'그림자 서기', art:'clerk', hp:48, elite:1, moves:[{atk:12},{grow:3,guard:8},{atk:8,times:2},{atk:17}], lore:'밤마다 남의 서명을 연습한다. 잉크가 마르기 전에는 사람과 구별되지 않는다.'},
  sealbox:{name:'봉인된 상자', art:'box', hp:50, elite:1, moves:[{atk:13},{guard:12,jam:1},{atk:10,tire:1},{atk:18}], lore:'압수 목록에는 있지만 압수한 사람이 없다.'},
  box:    {name:'압수 상자', art:'box', hp:72, boss:1, moves:[{atk:12},{tire:1,guard:9},{atk:17},{atk:7,times:2}], rage:'상자 뚜껑이 찢어졌다', lore:'지하 1층의 주인. 삼킨 장부를 등에 지고 다닌다.'},
  notice: {name:'붉은 고지서', art:'notice', hp:92, boss:1, moves:[{atk:12},{curse:1,atk:7},{grow:3,guard:6},{atk:20}], rage:'붉은 봉랍이 녹아내린다', lore:'지하 2층의 주인. 받은 사람의 이름을 하나씩 지운다.'},
  ball:   {name:'가산세 덩어리', art:'ball', hp:104, boss:1, moves:[{atk:15},{grow:4},{atk:9,times:2},{atk:20},{curse:1,guard:10}], rage:'사슬이 끊어졌다', lore:'지하 3층의 주인. 미룬 날만큼 무거워진다.'},
  snake:  {name:'영수증 뱀', art:'snake', hp:28, moves:[{atk:6,times:2},{curse:1},{atk:12}], lore:'증빙이 빠진 지출마다 한 뼘씩 길어진다. 합계가 적힌 꼬리는 아무도 보지 못했다.'},
  rat:    {name:'월급 쥐', art:'rat', hp:24, moves:[{atk:7},{steal:8,atk:5},{atk:9}], lore:'세금을 떼기 전의 월급만 골라 갉는다. 월급날이 지나면 봉투가 얇아져 있다.'},
  leech:  {name:'원천 거머리', art:'leech', hp:28, moves:[{atk:6,drain:1},{atk:9},{atk:6,drain:1}], lore:'돈이 건너가기 전에 제 몫부터 떼어 문다. 다음 달 10일이면 세무서에 토해 낸다.'},
  moth:   {name:'세금계산서 나방', art:'moth', hp:24, moves:[{jam:1,atk:4},{atk:8},{atk:5,times:2}], lore:'파는 쪽 날개와 사는 쪽 날개의 숫자가 같아야 난다. 한 칸이 비면 제자리를 맴돈다.'},
  crab:   {name:'동전 게', art:'crab', hp:28, moves:[{guard:6},{atk:12},{atk:9,guard:4}], lore:'물건값에 섞여 들어온 부가세를 제 돈인 줄 안다. 내놓으라고 하면 옆으로 달아난다.'},
  centi:  {name:'바코드 지네', art:'centi', hp:27, moves:[{atk:3,times:4},{grow:2},{atk:4,times:3}], lore:'마디마다 팔린 물건의 값이 찍혀 있다. 찍히지 않은 마디는 빠뜨린 매출이다.'},
  bailiff:{name:'압류 집행관', art:'bailiff', hp:52, elite:1, moves:[{atk:13},{curse:1,guard:8},{atk:9,times:2},{tire:1,atk:12}], lore:'독촉장의 기한마저 넘기면 찾아온다. 붉은 딱지가 붙으면 주인도 팔지 못한다.'},

  tome:   {name:'기준서 미믹', art:'tome', hp:36, moves:[{atk:9},{guard:8},{atk:13}], lore:'펼쳐 본 사람보다 베고 잔 사람이 많다. 문단 번호를 잘못 대면 문다.'},
  stock:  {name:'재고 더미', art:'stock', hp:43, moves:[{atk:7,guard:5},{grow:2},{atk:12}], lore:'장부의 개수와 창고의 개수가 다른 밤에 일어난다. 다시 세면 또 다르다.'},
  husk:   {name:'영업권 껍데기', art:'husk', hp:27, moves:[{atk:11},{curse:1,atk:4},{atk:8}], lore:'회사를 사며 순자산보다 더 얹어 준 값이다. 해마다 속이 비었는지 두드려 봐야 한다.'},
  statue: {name:'금 간 석상', art:'statue', hp:56, elite:1, moves:[{guard:12},{atk:14},{atk:8,times:2},{atk:17}], lore:'회수할 수 있는 돈이 장부금액보다 작아진 날 금이 갔다. 아직도 멀쩡한 척 앉아 있다.'},
  bloat:  {name:'부푼 자산', art:'bloat', hp:88, boss:1, moves:[{atk:12},{grow:3,guard:8},{atk:18},{tire:1,atk:8}], rage:'꿰맨 자리가 터진다', lore:'지하 4층의 주인. 깎을 때를 놓친 값이 배 속에서 부풀었다.'},
  crow:   {name:'사채 까마귀', art:'crow', hp:26, moves:[{atk:5,times:2},{steal:10,atk:6},{atk:12}], lore:'깃털이 전부 이자표다. 때마다 이자를 물어 가고 만기에는 원금을 찾으러 온다.'},
  egg:    {name:'충당부채 알', art:'egg', hp:40, moves:[{guard:10},{grow:3},{atk:17}], lore:'언제 얼마로 깨질지 모를 뿐 깨지기는 한다. 그래서 미리 부채로 적어 둔다.'},
  lizard: {name:'전환사채 도마뱀', art:'lizard', hp:34, moves:[{atk:10},{atk:7,guard:6},{atk:6,times:2}], lore:'빚으로 태어나 때가 되면 주식으로 허물을 벗는다. 몸 안에 부채와 자본이 함께 있다.'},
  knight: {name:'약속어음 기사', art:'knight', hp:50, elite:1, moves:[{atk:13},{guard:10,jam:1},{atk:15},{atk:8,times:2}], lore:'정한 날에 정한 돈을 주겠다는 종이를 접어 입었다. 만기일을 어긴 적이 없다.'},
  debit:  {name:'차변', art:'debit', hp:40, boss:1, bond:1, moves:[{atk:10},{guard:8},{atk:6,times:2},{guard:8,grow:2}], alone:'대변을 잃고 왼쪽으로 기운다', lore:'장부의 왼쪽을 지킨다. 자산이 늘거나 비용이 생기면 왼팔이 굵어진다.'},
  credit: {name:'대변', art:'credit', hp:40, boss:1, bond:1, moves:[{guard:8},{atk:11},{guard:8,curse:1},{atk:6,times:2}], alone:'차변을 잃고 오른쪽으로 기운다', lore:'장부의 오른쪽을 지킨다. 부채나 자본이 늘거나 수익이 생기면 오른팔이 굵어진다.'},
  bat:    {name:'환율 박쥐', art:'bat', hp:19, moves:[{atk:6,drain:1},{atk:4,times:3},{atk:12}], lore:'밤새 환율이 바뀌면 같은 외화도 값이 달라진다. 그때마다 한쪽 눈이 커진다.'},
  jelly:  {name:'현금 해파리', art:'jelly', hp:22, moves:[{jam:1,atk:6},{atk:12},{tire:1}], lore:'이익이 났다는데 자루에는 돈이 없다. 어디로 흘렀는지는 촉수가 안다.'},
  fox:    {name:'옵션 여우', art:'fox', hp:20, moves:[{atk:13},{guard:6,atk:7},{curse:1,atk:7}], lore:'살 권리나 팔 권리만 쥐고 의무는 없다. 불리한 날에는 꼬리를 말고 사라진다.'},
  mask:   {name:'분식 화가', art:'mask', hp:40, elite:1, moves:[{grow:3,guard:8},{atk:16},{curse:1,atk:9},{atk:9,times:2}], lore:'없는 매출은 그려 넣고 있는 빚은 덧칠한다. 물감이 마르기 전에 결산을 끝낸다.'},
  parent: {name:'지배기업', art:'parent', hp:73, boss:1, moves:[{atk:13},{call:'sub', or:{atk:12}},{atk:9,times:2},{atk:18}], rage:'건물의 불이 한꺼번에 켜진다', lore:'지하 6층의 주인. 실에 매단 회사를 모두 제 재무제표에 합친다.'},
  sub:    {name:'종속기업', art:'sub', hp:12, aide:1, moves:[{atk:4},{guard:5}], lore:'실이 당기는 대로 움직인다. 한집안끼리 사고판 것은 합칠 때 지워진다.'},

  doll:   {name:'만들다 만 인형', art:'doll', hp:30, moves:[{atk:8},{tire:1,atk:4},{atk:11}], lore:'월말까지 다 만들지 못한 재공품이다. 여태 들어간 솜과 바느질만큼만 값이 매겨진다.'},
  cog:    {name:'톱니 벌레', art:'cog', hp:24, moves:[{atk:4,times:2},{grow:2,atk:3},{atk:5,times:2}], lore:'기계가 돈 시간을 먹고 자란다. 많이 먹은 제품일수록 간접비가 더 얹힌다.'},
  smog:   {name:'간접비 매연', art:'smog', hp:32, moves:[{jam:1,atk:5},{guard:6,atk:6},{atk:10}], lore:'어느 제품에서 나왔는지 짚을 수 없는 비용이 떠다닌다. 공장 전체가 나눠 마신다.'},
  spider: {name:'배부 거미', art:'spider', hp:56, elite:1, moves:[{atk:5,times:3},{jam:1,guard:8},{atk:15},{curse:1,atk:8}], lore:'간접비를 관으로 빨아들여 제품마다 나눠 붓는다. 기준이 틀리면 엉뚱한 제품이 넘친다.'},
  belt:   {name:'멈추지 않는 컨베이어', art:'belt', hp:84, boss:1, moves:[{atk:4,times:3},{call:'doll', or:{atk:10}},{atk:16},{tire:1,guard:8}], rage:'벨트가 미친 듯이 빨라진다', lore:'지하 7층의 주인. 앞 공정에서 쌓인 원가를 다음 공정으로 쉬지 않고 넘긴다.'},
  gap:    {name:'차이 그림자', art:'gap', hp:30, moves:[{atk:11},{curse:1,atk:5},{atk:9}], lore:'정해 둔 원가와 실제 원가가 어긋난 만큼 벌어진다. 유리할 때도 틈은 틈이다.'},
  stake:  {name:'고정비 말뚝', art:'stake', hp:34, moves:[{guard:7},{atk:11},{atk:15}], lore:'공장이 쉬는 날에도 박혀 있다. 많이 만들수록 하나가 나눠 지는 무게는 준다.'},
  bee:    {name:'공헌이익 벌', art:'bee', hp:21, moves:[{atk:4,times:2},{atk:8},{atk:4,times:3}], lore:'하나 팔릴 때마다 꿀을 한 방울 모은다. 고정비를 다 채우고 남은 꿀이 이익이다.'},
  inspector:{name:'표준 검사관', art:'inspector', hp:54, elite:1, moves:[{atk:13},{tire:1,guard:10},{atk:8,times:2},{atk:17}], lore:'제품 하나에 들어야 할 원가를 미리 정해 둔다. 1원만 달라도 이유를 적게 한다.'},
  pivot:  {name:'기울어진 손익분기점', art:'pivot', hp:84, boss:1, moves:[{atk:13},{grow:3},{atk:8,times:2},{guard:10,curse:1},{atk:19}], rage:'두 철골이 반대쪽으로 넘어간다', lore:'지하 8층의 주인. 매출과 총원가가 만나는 한 점에서 눈을 뜬다.'},
  bones:  {name:'매몰비용 해골', art:'bones', hp:18, rise:1, moves:[{atk:8},{guard:5,atk:5},{atk:11}], lore:'이미 써서 되돌릴 수 없는 돈을 아직도 파낸다. 묻어 두고 가면 한 번 더 일어선다.'},
  hound:  {name:'예산 사냥개', art:'hound', hp:26, moves:[{atk:5,times:2},{grow:2,atk:5},{atk:11}], lore:'정한 금액을 넘기면 냄새를 맡고 짖는다. 12월에는 남긴 부서 앞에서도 짖는다.'},
  signpost:{name:'갈림길 표지판', art:'signpost', hp:30, moves:[{atk:8},{jam:1,guard:7},{atk:13}], lore:'길마다 달라지는 돈만 적혀 있다. 어느 길로 가도 똑같이 드는 돈은 묻지 않는다.'},
  broker: {name:'대체가격 상인', art:'broker', hp:56, elite:1, moves:[{steal:15,atk:8},{atk:15},{guard:12,curse:1},{atk:11,times:2}], lore:'한 회사의 두 부서 사이에서 값을 부른다. 파는 쪽이 웃으면 사는 쪽이 화낸다.'},
  deadline:{name:'마감', art:'deadline', hp:70, boss:1, moves:[{atk:11},{grow:2,guard:8},{atk:7,times:2},{curse:1,atk:8},{atk:16}], rage:'붉은 초침이 멈춘다', lore:'지하 9층의 주인. 미뤄 둔 일을 모두 삼키고 11시에 서 있다.'},
  shade:  {name:'그림자', art:'shade', hp:24, aide:1, moves:[{curse:1,atk:4},{atk:6},{guard:6}], lore:'읽지 않은 서류에도 같은 힘으로 도장을 찍는다. 몇 해째냐고 물어본 사람이 없다.'}
};
const BOND = 5, RISE = .4, CALLS = 2;                                  // 짝을 잃었을 때 오르는 공격력, 다시 일어날 때 체력 비율, 전투마다 부하를 부르는 횟수
/* 적의 다음 행동을 낱말로. m은 E.intent가 준 값. total은 줄어들 것을 다 뺀 실제 피해(내 방어를 빼기 전) */
const hitWord = m => m.times > 1 && m.total === m.atk * m.times ? `${m.atk} × ${m.times}` : `${m.total}`;
function moveWords(m){
  if (!m) return []; if (m.skip) return ['멈춤']; const a = [];
  if (m.was) a.push(`공격 ${hitWord(m)}`); if (m.drain) a.push('준 피해만큼 회복'); if (m.steal) a.push(`잔돈 ${m.steal} 훔침`);
  if (m.guard) a.push(`방어 ${m.guard}`); if (m.grow) a.push(`공격력 ${m.grow} 증가`); if (m.call) a.push(`${FOES[m.call].name} 1마리 부름`);
  if (m.tire) a.push(`내 기력 ${m.tire} 감소`); if (m.jam) a.push(`내 카드 ${m.jam}장 감소`); if (m.curse) a.push(`저주 ${m.curse}장`); return a;
}
const foeWords = id => { const f = FOES[id], a = []; if (f.bond) a.push(`짝이 쓰러지면 공격력 ${BOND} 증가`); if (f.rise) a.push(`처음 쓰러지면 체력 ${RISE * 100}%로 한 번 다시 일어남`); if (f.moves.some(m => m.call)) a.push(`부하를 전투마다 ${CALLS}번까지 부름`); if (f.moves.some(m => m.steal)) a.push('쓰러뜨리면 훔친 잔돈을 돌려받음'); return a; };

/* 과목 = 장. st는 그 과목의 층 번호, bg는 전투 배경 */
const CHAPTERS = [
  {id:0, sub:'세무', name:'1장 세무 서고', place:'서고', st:[0,1,2], bg:'bg'},
  {id:1, sub:'재무', name:'2장 맞지 않는 장부의 층', place:'장부실', st:[3,4,5], bg:'bg-fa'},
  {id:2, sub:'원가', name:'3장 멈추지 않는 공장', place:'공장', st:[6,7,8], bg:'bg-cm'}
];
const chOf = st => Math.floor(st / 3);
/* 층. foes 혼자 나오는 적, enc 함께 나오는 편성(둘, 셋), scale 기본 세기. 재무·원가(match)는 동료 레벨에 맞춰 더 세짐 */
const STAGES = [
  {id:0, ch:0, name:'지하 1층 법인세 서고', short:'법인세', foes:['letter','crate','snake'], enc:[['letter','snake'],['crate','letter'],['snake','snake'],['letter','letter'],['crate','snake'],['letter','snake','letter'],['snake','letter','snake'],['crate','letter','letter']], elite:['clerk'], boss:'box', scale:1, bg:'bg'},
  {id:1, ch:0, name:'지하 2층 소득세 서고', short:'소득세', foes:['mite','rat','leech'], enc:[['mite','mite'],['rat','mite'],['leech','rat'],['mite','leech'],['letter','rat'],['mite','rat','mite'],['rat','leech','rat'],['leech','mite','mite']], elite:['clerk','sealbox'], boss:'notice', scale:1.36, bg:'bg'},
  {id:2, ch:0, name:'지하 3층 부가가치세 서고', short:'부가가치세', foes:['moth','crab','centi'], enc:[['moth','moth'],['crab','moth'],['centi','moth'],['crab','centi'],['centi','mite'],['moth','centi','moth'],['crab','moth','moth'],['centi','mite','moth']], elite:['bailiff','sealbox'], boss:'ball', scale:1.66, bg:'bg'},
  {id:3, ch:1, name:'지하 4층 자산 장부실', short:'자산', foes:['tome','stock','husk'], enc:[['tome','husk'],['stock','husk'],['husk','husk'],['tome','stock'],['tome','tome'],['husk','tome','husk'],['stock','husk','husk'],['tome','husk','stock']], elite:['statue'], boss:'bloat', scale:1, match:1, bg:'bg-fa'},
  {id:4, ch:1, name:'지하 5층 부채와 수익 장부실', short:'부채와 수익', foes:['crow','egg','lizard'], enc:[['crow','crow'],['egg','crow'],['lizard','crow'],['egg','lizard'],['lizard','lizard'],['crow','egg','crow'],['lizard','crow','crow'],['egg','lizard','crow']], elite:['knight'], boss:['debit','credit'], scale:1.36, match:1, bg:'bg-fa'},
  {id:5, ch:1, name:'지하 6층 특수회계 장부실', short:'특수회계', foes:['bat','jelly','fox'], enc:[['bat','bat'],['jelly','bat'],['fox','bat'],['fox','jelly'],['jelly','jelly'],['bat','fox','bat'],['jelly','bat','bat'],['fox','jelly','bat']], elite:['mask'], boss:'parent', scale:1.66, match:1, bg:'bg-fa'},
  {id:6, ch:2, name:'지하 7층 원가계산 공장', short:'원가계산', foes:['doll','cog','smog'], enc:[['doll','cog'],['smog','cog'],['cog','cog'],['doll','smog'],['doll','doll'],['cog','doll','cog'],['smog','cog','cog'],['doll','cog','smog']], elite:['spider'], boss:'belt', scale:1, match:1, bg:'bg-cm'},
  {id:7, ch:2, name:'지하 8층 표준원가 공장', short:'표준원가', foes:['gap','stake','bee'], enc:[['bee','bee'],['stake','bee'],['gap','bee'],['stake','gap'],['gap','gap'],['bee','gap','bee'],['stake','bee','bee'],['gap','stake','bee']], elite:['inspector'], boss:'pivot', scale:1.36, match:1, bg:'bg-cm'},
  {id:8, ch:2, name:'지하 9층 의사결정 공장', short:'의사결정', foes:['bones','hound','signpost'], enc:[['bones','bones'],['hound','bones'],['signpost','hound'],['signpost','bones'],['hound','hound'],['bones','hound','bones'],['signpost','bones','bones'],['hound','signpost','bones']], elite:['broker'], boss:['deadline','shade'], scale:1.66, match:1, bg:'bg-cm'}
];
// 과목에 나오는 적 모두(부하 포함). 되살아난 오답은 세무에 넣음
const foesOf = ch => [...new Set([...STAGES.filter(s => s.ch === ch).flatMap(s => [...s.foes, ...s.enc.flat(), ...s.elite, ...[].concat(s.boss)]).flatMap(f => [f, ...FOES[f].moves.flatMap(m => m.call || [])]), ...(ch ? [] : ['wraith'])])];
/* 함께 나올 때 한 마리의 체력·공격 배율. [혼자, 둘, 셋] */
const MANY = {hp:[1,.5,.36], atk:[1,.6,.44]};
/* 재무·원가: 세 사람의 레벨·등급·장비에 맞춘 세기. 평균 레벨 몫 [레벨, 세기](사이 값은 이어서 계산)에 등급 몫과 장비 몫을 더함.
   층 기본값보다 낮아지지 않고, 판을 시작할 때 정해짐. 등급·장비 몫은 실제로 강해지는 폭보다 작게 두어 키울수록 쉬워짐 */
const LEVEL_SCALE = [[1,1.06],[3,1.36],[5,1.6],[7,2.15],[8,2.3],[10,2.3]], GRADE_SCALE = [0,.05,.35,.5,.9], GEAR_SCALE = [.1,.2,.45,.6,.8];
function levelScale(st, team){
  const s = STAGES[st]; if (!s.match) return s.scale; const avg = f => team.reduce((a, k) => a + f(k), 0) / team.length, lv = avg(k => k.lv), L = LEVEL_SCALE, i = Math.max(1, L.findIndex(x => x[0] >= lv)), [a, x] = L[i - 1], [b, y] = L[i];
  return Math.max(s.scale, Math.round((x + (y - x) * (Math.min(b, lv) - a) / (b - a) + avg(k => GRADE_SCALE[k.g] + k.gear)) * 100) / 100);
}
/* 난이도. 재무·원가는 적이 이미 동료 레벨에 맞춰져 있어 더해지는 몫이 작음(match). 화면은 diffOf로 읽기 */
const DIFF = [
  {name:'일상', text:'처음 내려가는 밤', hp:1, atk:1, ink:1, luck:0},
  {name:'결산', text:'적 체력 70%, 공격 45% 증가. 잉크 1.5배, 높은 등급 확률 증가', hp:1.7, atk:1.45, ink:1.5, luck:1, match:{text:'적 체력 8%, 공격 4% 증가. 잉크 1.5배, 높은 등급 확률 증가', hp:1.08, atk:1.04}},
  {name:'세무조사', text:'적 체력 115%, 공격 75% 증가. 잉크 2배, 높은 등급 확률 크게 증가', hp:2.15, atk:1.75, ink:2, luck:2, match:{text:'적 체력 15%, 공격 8% 증가. 잉크 2배, 높은 등급 확률 크게 증가', hp:1.15, atk:1.08}}
];
const diffOf = (st, i) => STAGES[st].match ? {...DIFF[i], ...DIFF[i].match} : DIFF[i];
const NODE = {battle:'전투', elite:'정예', boss:'우두머리', shop:'지하 매점', rest:'난로', event:'사건', chest:'서류함', ghost:'되살아난 오답'};
if (typeof module !== 'undefined') module.exports = {FOES, BOND, RISE, CALLS, hitWord, moveWords, foeWords, CHAPTERS, chOf, STAGES, foesOf, MANY, LEVEL_SCALE, GRADE_SCALE, GEAR_SCALE, levelScale, DIFF, diffOf, NODE};
