# 플레이스토어 등록 문구 — 다국어 (초안)

한국어(기본) 문구는 [store-listing.md](store-listing.md) 에 있어요. 아래는 Play Console → 기본 스토어 등록정보 → **번역 추가** 에 넣을 언어별 문구예요.

- 글자 수는 Play Console 과 같은 방식(유니코드 문자 수, NFC)으로 계산했어요. 제한: 앱 이름 30자 · 간단한 설명 80자 · 자세한 설명 4000자
- 앱 이름은 기기에 보이는 이름(`android/app/src/main/res/values-*/strings.xml` · 앱 안의 `app.name`)과 맞췄어요
- 기능 설명은 한국어 원문과 같은 의미로 옮겼고, 과장 표현(최고 · 1위 · 무료 최강 등)이나 후기 인용은 넣지 않았어요 (Play 정책)
- 스페인어는 Play Console 에서 `es-419`(중남미)와 `es-ES`(스페인) 두 칸이 있어요 — 같은 문구를 둘 다 넣어도 돼요 (화폐 기호 없는 문구라 공통)
- 문구를 바꾸면 `node` 로 글자 수를 다시 확인하세요: `node -e "console.log([...require('fs').readFileSync(0,'utf8').trim().normalize('NFC')].length)" < 파일`

## 글자 수 요약

| 언어 | 앱 이름 (≤30) | 간단한 설명 (≤80) | 자세한 설명 (≤4000) |
|---|---|---|---|
| English (en-US) | 28 | 77 | 2409 |
| 日本語 (ja-JP) | 21 | 44 | 1165 |
| 简体中文 (zh-CN) | 17 | 36 | 808 |
| 繁體中文 (zh-TW) | 17 | 36 | 814 |
| Español (es-419 / es-ES) | 29 | 79 | 2805 |
| Português (pt-BR) | 29 | 80 | 2652 |
| Deutsch (de-DE) | 28 | 78 | 2710 |
| Français (fr-FR) | 30 | 80 | 2927 |
| Tiếng Việt (vi-VN) | 30 | 77 | 2456 |

---

## English (en-US)

### 앱 이름 (28/30자)
Hold'em Manager: Blind Timer

### 간단한 설명 (77/80자)
Blind timer, payouts & side pots for home poker games. No ads, works offline.

### 자세한 설명 (2409/4000자)

```text
A helper for running home games with friends or poker club tournaments. Put one tablet or phone on the table and keep track of blind times, buy-ins and payouts, and pots all in one place.

■ Blind timer
· Shows the level, time left, current blinds and ante, next blinds and time until the next break in large type
· Turbo / Standard / Deep stack presets follow blind schedules commonly used in card rooms and tournaments
· Change the starting blinds, level length and break length with one tap, or edit each level line by line
· Antes: BB ante (today's tournament standard) or an ante from every player, starting at any level
· Sound and vibration alerts when the blinds go up and when a break starts or ends
· "Timer only" mode shows just the clock, big and clear
· Tap the big numbers to start or pause, adjust by ±1 minute, or jump between levels
· The screen stays on during the game

■ Players & payouts
· Record entries, re-entries, rebuys and add-ons with one tap
· Just tap players as they bust and the standings sort themselves out
· See entries, total points and players left at a glance
· Automatic payouts: choose percentages that adjust to the number of entries, fixed amounts per place, or prizes (e.g. a gift card)
· When the game ends, copy the results and paste them straight into your group chat
· Load last game's players, shuffle seats
· Cash games: tracks top-ups and each player's net result

■ Pot calculator
· Tap an empty seat on the table to seat a player
· Play the hand with Fold / Check / Call / Bet · Raise / All-in buttons; the dealer button, blinds, antes and turn order follow automatically
· Main and side pots are split automatically, even with several players all-in
· Just pick the winner and chips are paid out automatically (including split pots, odd chips and returned uncalled bets)
· Undo one step at a time, cancel a hand, or even undo the last hand if you moved on by mistake

■ Save your blind structures
· Save structures you use often under a name and load them in one tap next game

■ Privacy
· No sign-up, no ads, no data collection
· All records stay on your device and the app works without an internet connection
· Close the app and reopen it: your game continues right where you left off

※ This app is a timer and calculator to help run games. Do not use it for real-money gambling. The app has no payments, betting or cash-out features.

Made by Minani99
```

---

## 日本語 (ja-JP)

### 앱 이름 (21/30자)
ホールデムマネージャー ブラインドタイマー

### 간단한 설명 (44/80자)
ホームゲーム向けのブラインドタイマー、精算、サイドポット計算。広告なし・オフライン対応。

### 자세한 설명 (1165/4000자)

```text
友だちとのホームゲームやポーカーバーのトーナメント進行をサポートするアプリです。テーブルにタブレットかスマホを1台置くだけで、ブラインドの時間、参加費の精算、ポット計算をまとめて管理できます。

■ ブラインドタイマー
・レベル、残り時間、現在のブラインドとアンティ、次のブラインド、次の休憩までの時間を大きな文字で表示
・ターボ / スタンダード / ディープスタックのプリセットは、ポーカールームや大会でよく使われるブラインド進行そのままです
・開始ブラインド、レベル時間、休憩時間をボタンひとつで変更。レベルを1行ずつ編集することもできます
・アンティ:BBアンティ(最近の大会の標準)または全員アンティ、好きなレベルから開始
・ブラインドが上がるとき、休憩の開始・終了時に通知音とバイブでお知らせ
・「タイマーだけ表示」で時計だけを大きく表示
・大きな数字をタップしてすぐにスタート・一時停止、±1分の調整、レベル移動も可能
・ゲーム中は画面が消えません

■ 精算
・エントリー、リエントリー、リバイ、アドオンをワンタップで記録
・脱落した順にタップするだけで順位が決まります
・エントリー数、合計ポイント、残り人数がひと目でわかります
・自動プライズ:参加人数に合わせた割合 / 順位ごとの固定額 / 賞品(例:ギフトカード)から選べます
・ゲーム終了後は結果をコピーして、グループチャットにそのまま貼り付けられます
・前回のメンバーの読み込み、席のシャッフル
・キャッシュゲームでは追加バイインと収支を計算します

■ ポット計算
・テーブルの空席をタップしてプレイヤーを座らせます
・フォールド / チェック / コール / ベット・レイズ / オールインのボタンでハンドを進めると、ディーラーボタン、ブラインド、アンティ、アクション順が自動で進みます
・オールインが複数いても、メインポットとサイドポットを自動で分けます
・勝者を選ぶだけでチップを自動分配(スプリット、端数チップ、コールされなかったベットの返却を含む)
・1ステップずつの取り消し、ハンドのキャンセル、うっかり進めた直前のハンドの取り消しにも対応

■ ブラインド構成の保存
・よく使う構成に名前を付けて保存し、次のゲームでワンタップで読み込めます

■ プライバシー
・会員登録なし、広告なし、データ収集なし
・すべての記録は端末内にのみ保存され、インターネットなしで動作します
・アプリを閉じて開き直しても、ゲームはそのまま続きから

※ このアプリはゲーム進行を助けるタイマー・計算ツールです。実際のお金を賭けるギャンブルには使用しないでください。アプリ内に決済、ベッティング、換金の機能はありません。

Made by Minani99
```

---

## 简体中文 (zh-CN)

### 앱 이름 (17/30자)
德州扑克管理器 - 盲注计时与结算

### 간단한 설명 (36/80자)
适合家庭局的德州扑克盲注计时器、结算与边池计算工具。无广告，可离线使用。

### 자세한 설명 (808/4000자)

```text
帮助你组织朋友间的家庭局或扑克俱乐部比赛。只需在桌上放一台平板或手机，就能同时管理盲注时间、报名费结算和底池计算。

■ 盲注计时器
· 用大字显示级别、剩余时间、当前盲注和前注、下一级盲注以及距下次休息的时间
· 快速 / 标准 / 深筹码预设，沿用扑克室和比赛中常用的盲注结构
· 一键修改起始盲注、级别时长和休息时长，也可以逐行编辑每个级别
· 前注：大盲前注（目前比赛的主流做法）或全员前注，可从任意级别开始
· 盲注上涨、休息开始和结束时，用提示音和振动提醒
· “仅显示计时器”模式可将时钟放大显示
· 点击大数字即可开始或暂停，还能 ±1 分钟调整和切换级别
· 游戏期间屏幕保持常亮

■ 结算
· 一键记录报名、再入场、重购和加购
· 按淘汰顺序点击，名次自动排好
· 报名人次、总积分和剩余人数一目了然
· 自动奖励：可选择按报名人数调整的比例 / 各名次固定金额 / 奖品（例如礼品卡）
· 游戏结束后可复制结果，直接粘贴到群聊
· 导入上一局的玩家、随机换座
· 现金局会计算追加买入和每位玩家的盈亏

■ 底池计算
· 点击桌上的空座位让玩家入座
· 用 弃牌 / 过牌 / 跟注 / 下注 · 加注 / 全下 按钮进行牌局，庄家按钮、盲注、前注和行动顺序会自动跟进
· 即使多人全下，也会自动拆分主池和边池
· 只需选择赢家，筹码自动分配（包括平分底池、零头筹码和退还未被跟注的下注）
· 支持逐步撤销、取消本手牌，甚至撤销误操作进入下一手前的上一手牌

■ 保存盲注结构
· 将常用结构命名保存，下次游戏一键导入

■ 隐私
· 无需注册，无广告，不收集任何数据
· 所有记录仅保存在设备上，无需联网即可使用
· 关闭应用再打开，牌局会从上次的位置继续

※ 本应用是辅助游戏进行的计时和计算工具。请勿用于真钱赌博。应用内不提供付款、投注或兑换功能。

Made by Minani99
```

---

## 繁體中文 (zh-TW)

### 앱 이름 (17/30자)
德州撲克管理器 - 盲注計時與結算

### 간단한 설명 (36/80자)
適合家庭局的德州撲克盲注計時器、結算與邊池計算工具。無廣告，可離線使用。

### 자세한 설명 (814/4000자)

```text
協助你主持朋友間的家庭局或撲克俱樂部比賽。只要在桌上放一台平板或手機，就能同時掌握盲注時間、報名費結算和底池計算。

■ 盲注計時器
· 以大字顯示級別、剩餘時間、目前盲注與前注、下一級盲注，以及距離下次休息的時間
· 快速 / 標準 / 深籌碼預設，沿用撲克室和比賽中常用的盲注結構
· 一鍵修改起始盲注、級別時間和休息時間，也可以逐行編輯每個級別
· 前注：大盲前注（目前比賽的主流做法）或全員前注，可從任意級別開始
· 盲注上漲、休息開始和結束時，以提示音和震動提醒
· 「只顯示計時器」模式可將時鐘放大顯示
· 點擊大數字即可開始或暫停，還能 ±1 分鐘調整和切換級別
· 遊戲期間螢幕保持開啟

■ 結算
· 一鍵記錄報名、再進場、重購和加購
· 依淘汰順序點擊，名次自動排好
· 報名人次、總積分和剩餘人數一目瞭然
· 自動獎勵：可選擇依報名人數調整的比例 / 各名次固定金額 / 獎品（例如禮品卡）
· 遊戲結束後可複製結果，直接貼到群組聊天
· 匯入上一局的玩家、隨機換座
· 現金局會計算追加買入和每位玩家的輸贏

■ 底池計算
· 點擊桌上的空位讓玩家入座
· 用 棄牌 / 過牌 / 跟注 / 下注 · 加注 / 全下 按鈕進行牌局，莊家按鈕、盲注、前注和行動順序會自動跟上
· 即使多人全下，也會自動拆分主池和邊池
· 只要選出贏家，籌碼自動分配（包括平分底池、零頭籌碼和退還未被跟注的下注）
· 支援逐步復原、取消本手牌，甚至復原誤按進入下一手前的上一手牌

■ 儲存盲注結構
· 將常用結構命名儲存，下次遊戲一鍵匯入

■ 隱私
· 免註冊、無廣告、不收集任何資料
· 所有紀錄只儲存在裝置上，不需網路即可使用
· 關閉應用程式再打開，牌局會從上次的地方繼續

※ 本應用程式是協助遊戲進行的計時與計算工具。請勿用於真錢賭博。應用程式內不提供付款、投注或兌換功能。

Made by Minani99
```

---

## Español (es-419 / es-ES)

### 앱 이름 (29/30자)
Hold'em Manager: Reloj ciegas

### 간단한 설명 (79/80자)
Reloj de ciegas, premios y bote secundario para partidas caseras. Sin anuncios.

### 자세한 설명 (2805/4000자)

```text
Un ayudante para organizar partidas caseras con amigos o torneos en clubes de póker. Pon una tablet o un móvil en la mesa y lleva el control del tiempo de las ciegas, los buy-ins y premios, y los botes, todo en un solo lugar.

■ Reloj de ciegas
· Muestra en letra grande el nivel, el tiempo restante, las ciegas y el ante actuales, las próximas ciegas y el tiempo hasta el siguiente descanso
· Los presets Turbo / Estándar / Deep stack siguen las estructuras de ciegas habituales en salas de póker y torneos
· Cambia las ciegas iniciales, la duración de los niveles y de los descansos con un toque, o edita cada nivel línea por línea
· Ante: ante BB (lo habitual hoy en torneos) o ante de todos los jugadores, desde el nivel que quieras
· Avisos con sonido y vibración cuando suben las ciegas y al empezar o terminar un descanso
· El modo "Solo reloj" muestra solo el reloj, grande y claro
· Toca los números grandes para iniciar o pausar, ajustar ±1 minuto o cambiar de nivel
· La pantalla no se apaga durante la partida

■ Jugadores y premios
· Registra entradas, reentradas, recompras y add-ons con un toque
· Solo toca a los jugadores a medida que quedan eliminados y la clasificación se ordena sola
· Consulta de un vistazo las entradas, los puntos totales y los jugadores restantes
· Premios automáticos: elige porcentajes que se ajustan al número de entradas, importes fijos por puesto o regalos (p. ej. una tarjeta regalo)
· Al terminar, copia los resultados y pégalos directamente en el chat del grupo
· Carga los jugadores de la última partida y sortea los asientos
· En partidas cash, calcula las recargas y el resultado neto de cada jugador

■ Calculadora de botes
· Toca un asiento libre de la mesa para sentar a un jugador
· Juega la mano con los botones No ir / Pasar / Igualar / Apostar · Subir / All-in; el botón del crupier, las ciegas, los antes y el orden de acción avanzan solos
· El bote principal y los secundarios se dividen automáticamente, aunque haya varios jugadores all-in
· Solo elige al ganador y las fichas se reparten automáticamente (incluidos repartos, fichas sobrantes y apuestas no igualadas que se devuelven)
· Deshaz paso a paso, cancela una mano o incluso deshaz la última mano si avanzaste por error

■ Guarda tus estructuras de ciegas
· Guarda con un nombre las estructuras que usas a menudo y cárgalas con un toque en la próxima partida

■ Privacidad
· Sin registro, sin anuncios, sin recopilación de datos
· Todos los registros se guardan solo en tu dispositivo y la app funciona sin conexión a internet
· Cierra la app y vuelve a abrirla: la partida sigue donde la dejaste

※ Esta app es un reloj y una calculadora para ayudar a llevar la partida. No la uses para apuestas con dinero real. La app no ofrece pagos, apuestas ni canje de dinero.

Made by Minani99
```

---

## Português (pt-BR)

### 앱 이름 (29/30자)
Hold'em Manager: Timer Blinds

### 간단한 설명 (80/80자)
Timer de blinds, premiação e side pot para jogos em casa. Sem anúncios, offline.

### 자세한 설명 (2652/4000자)

```text
Um ajudante para organizar jogos em casa com os amigos ou torneios em clubes de pôquer. Coloque um tablet ou celular na mesa e acompanhe o tempo dos blinds, os buy-ins e a premiação, e os potes, tudo num só lugar.

■ Timer de blinds
· Mostra em letras grandes o nível, o tempo restante, os blinds e o ante atuais, os próximos blinds e o tempo até o próximo intervalo
· Os presets Turbo / Padrão / Deep stack seguem as estruturas de blinds comuns em clubes e torneios
· Mude os blinds iniciais, a duração dos níveis e dos intervalos com um toque, ou edite cada nível linha por linha
· Ante: BB ante (o padrão atual dos torneios) ou ante de todos os jogadores, a partir do nível que você quiser
· Alertas com som e vibração quando os blinds sobem e quando um intervalo começa ou termina
· O modo "Só o timer" mostra apenas o relógio, grande e fácil de ler
· Toque nos números grandes para iniciar ou pausar, ajustar ±1 minuto ou trocar de nível
· A tela não desliga durante o jogo

■ Jogadores e premiação
· Registre entradas, reentradas, rebuys e add-ons com um toque
· Basta tocar nos jogadores conforme forem eliminados e a classificação se organiza sozinha
· Veja de relance as entradas, o total de pontos e os jogadores restantes
· Premiação automática: escolha porcentagens que se ajustam ao número de entradas, valores fixos por posição ou brindes (ex.: um vale-presente)
· No fim do jogo, copie os resultados e cole direto no grupo
· Carregue os jogadores do último jogo e sorteie os lugares
· No cash game, calcula as recompras e o saldo de cada jogador

■ Cálculo de potes
· Toque num lugar vazio da mesa para sentar um jogador
· Jogue a mão com os botões Desistir / Passar / Pagar / Apostar · Aumentar / All-in; o botão do dealer, os blinds, os antes e a ordem de ação avançam sozinhos
· O pote principal e os side pots são divididos automaticamente, mesmo com vários jogadores all-in
· Basta escolher o vencedor e as fichas são distribuídas automaticamente (incluindo divisões, fichas ímpares e apostas não pagas devolvidas)
· Desfaça passo a passo, cancele uma mão ou até desfaça a última mão se avançou por engano

■ Salve suas estruturas de blinds
· Salve com um nome as estruturas que você usa sempre e carregue-as com um toque no próximo jogo

■ Privacidade
· Sem cadastro, sem anúncios, sem coleta de dados
· Todos os registros ficam só no seu aparelho e o app funciona sem internet
· Feche o app e abra de novo: o jogo continua de onde parou

※ Este app é um timer e uma calculadora para ajudar a conduzir o jogo. Não o use para apostas com dinheiro real. O app não oferece pagamentos, apostas nem troca por dinheiro.

Made by Minani99
```

---

## Deutsch (de-DE)

### 앱 이름 (28/30자)
Hold'em Manager: Blind-Timer

### 간단한 설명 (78/80자)
Blind-Timer, Auszahlung, Side-Pot-Rechner für Pokerrunden. Werbefrei, offline.

### 자세한 설명 (2710/4000자)

```text
Ein Helfer für Homegames mit Freunden oder Turniere im Pokerclub. Leg ein Tablet oder Handy auf den Tisch und behalte Blind-Zeiten, Buy-ins und Auszahlung sowie die Pots an einem Ort im Blick.

■ Blind-Timer
· Zeigt Level, Restzeit, aktuelle Blinds und Ante, die nächsten Blinds und die Zeit bis zur nächsten Pause in großer Schrift
· Die Vorlagen Turbo / Standard / Deep Stack folgen gängigen Blind-Strukturen aus Cardrooms und Turnieren
· Start-Blinds, Level-Dauer und Pausendauer mit einem Tipp ändern oder jedes Level einzeln bearbeiten
· Ante: BB-Ante (heutiger Turnierstandard) oder Ante von allen Spielern, ab einem beliebigen Level
· Ton- und Vibrationssignal, wenn die Blinds steigen und wenn eine Pause beginnt oder endet
· Der Modus „Nur Timer“ zeigt groß nur die Uhr
· Auf die großen Zahlen tippen zum Starten oder Anhalten, ±1 Minute anpassen oder das Level wechseln
· Der Bildschirm bleibt während des Spiels an

■ Spieler & Auszahlung
· Entries, Re-Entries, Rebuys und Add-ons mit einem Tipp erfassen
· Einfach die Spieler in der Reihenfolge ihres Ausscheidens antippen – die Rangliste ergibt sich von selbst
· Entries, Gesamtpunkte und verbleibende Spieler auf einen Blick
· Automatische Auszahlung: Prozente passend zur Zahl der Entries, feste Beträge pro Platz oder Sachpreise (z. B. ein Gutschein)
· Nach dem Spiel das Ergebnis kopieren und direkt in den Gruppenchat einfügen
· Spieler der letzten Runde laden, Plätze mischen
· Im Cash Game werden Nachkäufe und das Ergebnis jedes Spielers berechnet

■ Pot-Rechner
· Auf einen freien Platz am Tisch tippen, um einen Spieler zu setzen
· Die Hand mit den Tasten Fold / Check / Call / Bet · Raise / All-in spielen – Dealer-Button, Blinds, Antes und Reihenfolge laufen automatisch mit
· Main-Pot und Side-Pots werden automatisch aufgeteilt, auch bei mehreren All-ins
· Nur den Gewinner wählen, die Chips werden automatisch verteilt (inklusive Split-Pots, ungerader Chips und Rückgabe nicht gecallter Einsätze)
· Schritt für Schritt rückgängig machen, eine Hand abbrechen oder sogar die letzte Hand zurückholen, wenn du versehentlich weitergetippt hast

■ Eigene Blind-Strukturen speichern
· Oft genutzte Strukturen unter einem Namen speichern und beim nächsten Spiel mit einem Tipp laden

■ Datenschutz
· Keine Registrierung, keine Werbung, keine Datenerhebung
· Alle Daten bleiben auf deinem Gerät, und die App funktioniert ohne Internetverbindung
· App schließen und wieder öffnen: Das Spiel geht genau dort weiter, wo du aufgehört hast

※ Diese App ist ein Timer und Rechner zur Unterstützung des Spielablaufs. Nutze sie nicht für Glücksspiel um echtes Geld. Die App bietet keine Zahlungs-, Wett- oder Auszahlungsfunktionen.

Made by Minani99
```

---

## Français (fr-FR)

### 앱 이름 (30/30자)
Hold'em Manager : Chrono poker

### 간단한 설명 (80/80자)
Chrono de blindes, gains et pots annexes pour vos parties. Sans pub, hors ligne.

### 자세한 설명 (2927/4000자)

```text
Un assistant pour animer vos parties entre amis ou les tournois de votre club de poker. Posez une tablette ou un téléphone sur la table et gérez au même endroit le temps des blindes, les buy-ins et les gains, ainsi que les pots.

■ Chrono des blindes
· Affiche en grand le niveau, le temps restant, les blindes et l'ante en cours, les blindes suivantes et le temps avant la prochaine pause
· Les modèles Turbo / Standard / Deep stack reprennent des structures de blindes courantes en club et en tournoi
· Changez les blindes de départ, la durée des niveaux et des pauses d'un seul geste, ou modifiez chaque niveau ligne par ligne
· Ante : ante BB (le standard actuel en tournoi) ou ante payée par tous, à partir du niveau de votre choix
· Alertes sonores et vibrations quand les blindes montent et au début ou à la fin d'une pause
· Le mode « Chrono seul » affiche uniquement l'horloge, en grand
· Touchez les grands chiffres pour lancer ou mettre en pause, ajuster de ±1 minute ou changer de niveau
· L'écran reste allumé pendant la partie

■ Joueurs et gains
· Enregistrez entrées, réentrées, recaves et add-ons d'un seul geste
· Touchez simplement les joueurs au fur et à mesure des éliminations : le classement s'établit tout seul
· Entrées, total des points et joueurs restants d'un coup d'œil
· Gains automatiques : pourcentages adaptés au nombre d'entrées, montants fixes par place ou lots (ex. une carte cadeau)
· À la fin de la partie, copiez les résultats et collez-les directement dans la discussion de groupe
· Rechargez les joueurs de la dernière partie, mélangez les sièges
· En cash game, calcule les rachats et le solde de chaque joueur

■ Calcul des pots
· Touchez un siège libre de la table pour installer un joueur
· Jouez la main avec les boutons Coucher / Parole / Suivre / Miser · Relancer / Tapis : le bouton, les blindes, les antes et l'ordre de parole suivent automatiquement
· Le pot principal et les pots annexes sont répartis automatiquement, même avec plusieurs joueurs à tapis
· Choisissez simplement le gagnant et les jetons sont distribués automatiquement (partages, jetons impairs et mises non suivies rendues compris)
· Annulez étape par étape, annulez une main, ou même revenez sur la dernière main si vous êtes passé à la suivante par erreur

■ Enregistrez vos structures de blindes
· Enregistrez sous un nom les structures que vous utilisez souvent et chargez-les d'un geste à la partie suivante

■ Confidentialité
· Sans inscription, sans publicité, sans collecte de données
· Toutes les données restent sur votre appareil et l'application fonctionne sans connexion internet
· Fermez l'application et rouvrez-la : la partie reprend là où vous l'aviez laissée

※ Cette application est un chrono et un outil de calcul pour aider à animer la partie. Ne l'utilisez pas pour des jeux d'argent réel. L'application ne propose ni paiement, ni pari, ni échange contre de l'argent.

Made by Minani99
```

---

## Tiếng Việt (vi-VN)

### 앱 이름 (30/30자)
Quản lý Hold'em: Hẹn giờ blind

### 간단한 설명 (77/80자)
Hẹn giờ blind, chia thưởng và tính side pot cho ván tại nhà. Không quảng cáo.

### 자세한 설명 (2456/4000자)

```text
Trợ thủ giúp bạn tổ chức ván chơi tại nhà cùng bạn bè hoặc giải đấu ở câu lạc bộ poker. Chỉ cần đặt một máy tính bảng hoặc điện thoại trên bàn là có thể theo dõi thời gian blind, phí tham gia, chia thưởng và tính pot ở cùng một chỗ.

■ Đồng hồ blind
· Hiển thị chữ lớn: level, thời gian còn lại, blind và ante hiện tại, blind tiếp theo và thời gian đến lần nghỉ tiếp theo
· Các mẫu Turbo / Tiêu chuẩn / Deep stack theo đúng cấu trúc blind thường dùng ở phòng poker và giải đấu
· Đổi blind khởi đầu, thời gian mỗi level và thời gian nghỉ chỉ với một lần chạm, hoặc chỉnh từng level một
· Ante: BB ante (chuẩn phổ biến ở các giải hiện nay) hoặc ante cho tất cả người chơi, bắt đầu từ level tùy chọn
· Báo bằng âm thanh và rung khi blind tăng, khi bắt đầu và kết thúc giờ nghỉ
· Chế độ "Chỉ đồng hồ" hiển thị đồng hồ thật lớn
· Chạm vào số lớn để bắt đầu hoặc tạm dừng, chỉnh ±1 phút hoặc chuyển level
· Màn hình luôn sáng trong khi chơi

■ Người chơi và chia thưởng
· Ghi lại lượt tham gia, re-entry, rebuy và add-on chỉ với một lần chạm
· Chỉ cần chạm theo thứ tự bị loại, bảng xếp hạng sẽ tự sắp xếp
· Xem nhanh số lượt tham gia, tổng điểm và số người còn lại
· Chia thưởng tự động: chọn theo tỷ lệ phù hợp với số người tham gia / số tiền cố định cho từng hạng / phần quà (ví dụ: thẻ quà tặng)
· Khi kết thúc, sao chép kết quả và dán ngay vào nhóm chat
· Tải lại người chơi ván trước, xáo chỗ ngồi
· Với cash game, ứng dụng tính mua thêm và lãi lỗ của từng người

■ Tính pot
· Chạm vào ghế trống trên bàn để xếp người chơi ngồi
· Chơi ván bài bằng các nút Bỏ bài / Check / Theo / Cược · Tố / All-in; nút dealer, blind, ante và thứ tự hành động tự động đi theo
· Dù có nhiều người all-in, main pot và side pot vẫn được chia tự động
· Chỉ cần chọn người thắng, chip được chia tự động (kể cả chia đôi pot, chip lẻ và trả lại cược không ai theo)
· Hoàn tác từng bước, hủy ván bài, thậm chí hoàn tác ván vừa rồi nếu lỡ chuyển sang ván mới

■ Lưu cấu trúc blind của bạn
· Đặt tên và lưu các cấu trúc hay dùng, ván sau chỉ cần một lần chạm để tải lại

■ Quyền riêng tư
· Không cần đăng ký, không quảng cáo, không thu thập dữ liệu
· Mọi dữ liệu chỉ lưu trên thiết bị và ứng dụng hoạt động không cần internet
· Đóng ứng dụng rồi mở lại, ván chơi vẫn tiếp tục như cũ

※ Ứng dụng này là công cụ hẹn giờ và tính toán hỗ trợ việc tổ chức ván chơi. Không sử dụng cho cờ bạc bằng tiền thật. Ứng dụng không có tính năng thanh toán, đặt cược hay đổi tiền.

Made by Minani99
```
