# SPEC_APP — методы `google.script.run`

**Вызов:** `run('имя', p)` → `{ ok: true, … }` или исключение с `error`.
**Доступ:** все методы через `appGuard_`: аккаунт должен быть в
`APP_ALLOWED` и иметь права на таблицу. **Запись** принимает `reqId`.
**Роли:** `owner` (по умолчанию), `seller` (колонки H–I листа `НАСТРОЙКИ`).
Продавцу из любых ответов вычищаются `b`, `kv`, `c`, `m`, `cost`, `margin`,
`profit` (`opsScrub_`).

## Склад и продажи (`WebApp.gs`)

| Метод | Параметры | Ответ | Кто |
|-------|-----------|-------|-----|
| `appInit` / `appRefresh` | `date` | `items`, `meta`, `sales`, `role`, `dump` | все |
| `appGetSales` | `date` | `sales` дня | все |
| `appDaysSummary` | `to` (дата, по умолчанию сегодня), `n` (1–31, по умолчанию 14) | `days[]`: `date`, `qty`, `sum`, `margin`, `rows[]` (`q`,`pr`,`y`,`ret`,`m`), `exp[]` (`k`,`sum`), `err` при сбое дня; свежие дни первыми | все (продавцу `margin`/`m` обнуляются) |
| `appAddSale` | `size,name,qty,price,pay,date,reqId` | `row`, индекс | все |
| `appFinishSale` | `keys,rows,date` | индекс (пересчёт FIFO) | все |
| `appUndoSale` | `row,date,reqId` | индекс | все |
| `appAddSaleBatch` | `items[≤12]{size,name,qty,price},total,comment,pay,date,reqId` | `rows,row,prices` | все |
| `appEditSale` | `row,date,qty,price` (размер/название не меняются) | индекс + итог дня | все |
| `appAddDayExpense` | `kind(exp/rent/pre),text,sum,date,reqId,key,rq` — особая строка дня: exp красная (минус, маржа минус), rent зелёная (плюс, без маржи), pre жёлтая (плюс, без маржи); для pre с `key` и `rq` пишется жёлтая строка с размером, названием и штуками (цена пустая, СУММА = задаток), под ней строка 💬 с текстом; старый FIFO считает её как продажу, остаток в таблице уменьшается; в свойствах скрипта `res[row]={k,q,d,sh:1}`, день не считает такую строку продажей | итог дня (+ items, res для pre) | exp/rent — владелец, pre — все |
| `appReleaseReserve` | `row,reqId` — клиент забрал предоплаченную позицию: строка предоплаты убирается из листа (остаток возвращается, FIFO пересчитан), дальше обычная продажа на полную сумму | items, res | все |
| `appUndoDayExpense` | `row,date` | итог дня | владелец |
| `appAddPurchase` / `appUndoPurchase` | см. код | индекс | все |
| `appAddReturn`, `appAddWriteoff`, `appApplyInventory` | см. код | индекс | все |
| `appStats` | `from,to` | итоги за период | owner |
| `appAbc` | `days` | ABC-анализ | owner |

## Деньги (`Ops.gs`, `WebApp.gs`)

| Метод | Параметры | Ответ | Кто |
|-------|-----------|-------|-----|
| `appOpsInit` | — | `role`, `pays[{n,fee,days,acc}]`, `cats`, `accs[{n,t,bal}]` (только owner) | все |
| `appSaveSettings` | `pays`, `cats`, `reqId` | `pays`, `cats` | owner |
| `appAddAccount` | `n`, `t`, `bal`, `reqId` | `accs` | owner |
| `appTransfer` | `from,to,sum,date?,note?,reqId` | `accs` | owner |
| `appAdjustAccount` | `acc`, `fact`, `reqId` | `accs`, `diff` | owner |
| `appAddExpense` | `cat,sum,note,date,acc?,file?,from,to,reqId` | `row`, `exp` | owner |
| `appUndoExpense` | `row,from,to,reqId` | `exp` | owner |
| `appGetExpenses` | `from,to` | `exp{sum,cats,rows}` | owner |
| `appBankInfo` | `from,to` | `fee`, `pays[{n,s,fee}]`, `pending{sum,fee,items}` | owner |
| `appDumpList` | — | `dump[{row,k,s,n,stop,price,start,st,o}]` | все |
| `appDumpSet` | `size,name,stop,price?,reqId` | `dump` | owner |
| `appDumpClear` | `row,reqId` | `dump` | owner |
| `appUploadFile` | `b64,mime,kind,reqId` | `url`, `name` | все |
| `appPhotoSave` | `k,b64,mime,reqId` | `id`, `url` | все |
| `appPhotoGet` | `k` | `data` (data-URL картинки) | все |
| `appAddUsedSale` | `size,name,qty,price,cost?,pay?,date?,reqId` | `row`, пакет дня | все |

## Ошибки

Ответ `ok:false, error` — текст причины по-русски («Укажите сумму расхода.»,
«Это действие доступно только владельцу.», «Таблица занята другой записью…»).
Прочие сбои — сообщение исключения.

## Запрошено / планы

| Что | Зачем | Статус |
|-----|-------|--------|
| Автопроводка продажи в `ДВИЖЕНИЕ_ДЕНЕГ` по способу оплаты | остатки счетов без ручной сверки | этап 2 |
| Методы закупок с балансом поставщиков | долги и предоплаты | этап 2 |


## Поля выдачи
- `sales.st = {turn, cost, unit}` — значения итоговых строк дня из листа ПРОДАЖИ («процентное соотношение дня к обороту / к себестоимости», «маржа на 1 шт (день)»), доли 0..1 или проценты; клиент после своих правок считает сам: маржа/выручка, маржа/себестоимость, маржа/штуки.
- `items[].pr` — цена нал без 900 ₸ (в прайсе они заложены под скидку клиенту, `APP_CASH_RESERVE`).
- `res` — предоплаты с позицией `{строка: {k,q,d,sh}}`; остаток `items[].o` уже уменьшен самой строкой в таблице.
- `sales.rows[].y` — способ оплаты строки из столбца `ОПЛАТА` листа ПРОДАЖИ (нал, QR, Kaspi, рассрочка; пусто у старых строк). Столбец создаётся при первой записи продажи. По нему интерфейс считает «нал в кассе» (`dayCash`).
- `items[].ph` — 1, если у позиции есть живое фото (`appPhotoGet` отдаёт картинку).
