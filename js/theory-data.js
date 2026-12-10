/* 原理精讲 · 课程数据
 * 从 explain.js 的 33 关知识库生成结构化讲义，每关配核心伪代码。
 * goal=lead, points=secs, note=note, check=quiz（自检题）
 */
(function(global){
'use strict';
var E=global.Explain;if(!E)return;

var CHAPTERS=[
{name:'第 1 章 · 密码学基础',items:['hash','funnel','signature','merkle','channel']},
{name:'第 2 章 · 账本与区块',items:['mempool','chain','nonce','doublespend','timestamp']},
{name:'第 3 章 · 共识机制',items:['consensus','pow','pos','fork','attack51','finality']},
{name:'第 4 章 · 网络与交易',items:['p2p','txlife','gas','propagate','sync']},
{name:'第 5 章 · 合约与 EVM',items:['statetable','bytecode','reentrancy','logs','oracle']},
{name:'第 6 章 · DeFi 与永续合约',items:['amm','liquidity','liquidation','leverage','indexprice','funding','liquidationengine']}
];

/* 每关的核心机制伪代码 */
var PSEUDO={
hash:`digest = SHA256(message)              // 任意长度 → 固定 256 位
assert SHA256(m) == SHA256(m)         // 确定性

m2 = replaceOneChar(m)
d2 = SHA256(m2)
flip = popcount(digest XOR d2)        // 约 128 位翻转

// 单向性：从 digest 反推 m 只能穷举 2^256
// 哈希 ≠ 加密：不可逆、无密钥、目的是指纹`,

funnel:`y  = H(x)                           // 正向：O(n)，瞬间完成
x' = H^-1(y)                          // 反向：不存在高效算法

for guess in bruteForce():
    if H(guess) == y: return guess    // 期望 2^256 次尝试

// 原像抵抗依赖"成本过高"，不是数学上绝对不可能
// 一旦量子或算力突破，hash 强度需重新评估`,

signature:`(pk, sk) = generateKeyPair()
sig = sign(sk, hash(tx))              // 私钥签名
assert verify(pk, hash(tx), sig)      // 公钥验签

tx' = tamper(tx)
assert !verify(pk, hash(tx'), sig)    // 篡改即刻失败

// 签名 = 身份证明 + 完整性证明 + 不可抵赖
// 私钥永不广播，验签只用公钥`,

merkle:`leaves = [H(tx_i) for tx in txs]
while len(leaves) > 1:
    leaves = [H(leaves[i] + leaves[i+1]) for i in pairs]
root = leaves[0]                      // Merkle 根写入区块头

// 证明 tx3 存在，只需兄弟路径（log2 n 个哈希）
proof = [H(tx2), H(H(tx0)+H(tx1)), ...]
assert verifyPath(tx3, proof, root)

// 轻节点只存 root，就能验证一笔交易`,

channel:`// 混合加密：对称 + 非对称各取所长
sessionKey = random()
cipher  = AES(sessionKey, message)          // 对称加密正文
wrapped = RSA(recipientPub, sessionKey)     // 公钥包住会话密钥
send(cipher, wrapped)

sessionKey = RSA(recipientPriv, wrapped)    // 私钥解开密钥
message = AES_decrypt(sessionKey, cipher)

// 非对称慢但安全分发，对称快但需共享密钥`,

mempool:`pool = PriorityQueue(key = gasPrice)
onReceive(tx):
    if validate(tx): pool.push(tx)
    if pool.size > LIMIT: evictLowest()

onBuildBlock():
    txs = pool.popTop(MAX_TXS)        // 出价高者优先打包
    return block(txs)

// 内存池是全节点各自维护的"等待室"
// 手续费市场在这里自然形成`,

chain:`block[i] = { data, prevHash: hash(block[i-1]) }
assert block[i].prevHash == hash(block[i-1])

block[2].data = tamper(...)            // 改一个区块
assert block[3].prevHash != hash(block[2])   // 后续全部失效

// 想掩盖篡改必须重算整条链，并追上诚实算力
// 这正是"链式防篡改"的本质`,

nonce:`target = 2^(256 - difficulty)
while true:
    h = hash(header + nonce)
    if h < target: return nonce       // 命中，出块
    nonce++                           // 难度↑ → 期望次数↑

// 挖矿不是解数学题，而是海量随机试验
// 比的是算力与电力成本，胜率 ∝ 算力占比`,

doublespend:`tx1 = { from: A, to: B, amount: 10 }
tx2 = { from: A, to: C, amount: 10 }   // 同一笔钱花两次

onConfirm(tx1): markSpent(tx1.input)
onReceive(tx2):
    if isSpent(tx2.input): reject(tx2) // 双花被拒

// 关键不是检测到双花，而是全网对"哪笔先确认"达成一致
// 共识解决了这个问题`,

timestamp:`block.t = median(peers.time)      // 取邻居时间中位数
assert prevBlock.t < block.t           // 单调递增
assert abs(block.t - now) < TOLERANCE  // 容错窗口

// 时间戳决定交易顺序
// 中位数 + 容错窗口抵抗单个恶意节点乱报时间`,

consensus:`for node in network:
    node.recv(candidate)
    if valid(candidate) and candidate.score > node.best.score:
        node.best = candidate
        node.broadcast(candidate)

// 诚实节点占多数 → 全部收敛到同一 best
// 共识 = 在不可信环境里对同一状态达成一致`,

pow:`while true:
    nonce = random()
    if hash(header + nonce) < target:
        broadcast(block)              // 胜者广播，获得奖励
        break

// 胜率 ∝ 算力占比
// 攻击需掌握 >50% 算力，成本极高
// 安全来自物理世界的能源投入`,

pos:`validators = [(addr, stake), ...]
proposer = weightedRandom(validators, stake)
if proposer.signs(block):
    if isDoubleSign(block): slash(proposer)   // 罚没质押

// 作恶成本 = 质押被罚，而非电费
// 权益越大，被选中概率越高，作恶代价也越大`,

fork:`onReceive(block):
    if valid(block):
        branch = attach(block)
        if branch.score > mainChain.score:
            mainChain = branch        // 选累计难度最高的链

// 短链上的交易回滚进内存池，等待重新打包
// 最长链原则是"多数算力投票"的具体实现`,

attack51:`if attackerRate > 0.5 * totalRate:
    privateChain = mineInSecret()     // 私下挖更长链
    if privateChain.score > main.score:
        main = privateChain           // 回滚已确认交易 → 双花

// 安全边界：诚实算力 > 50%
// 51% 攻击能重组近期交易，但改不了久远历史（成本递增）`,

finality:`confirmations = head.height - tx.height
pReorg = (q / p)^confirmations        // q=攻击算力, p=诚实算力
if confirmations >= 6:
    treatAsFinal(tx)                  // 概率性最终，非绝对

// 确认数越多，被回滚概率指数下降
// PoS 则通过检查点给出确定性最终性`,

p2p:`onReceive(msg, from):
    if msg.id in seen: return         // 去重，防环路
    seen.add(msg.id)
    process(msg)
    for peer in neighbors except from:
        send(msg, peer)               // gossip 洪泛扩散

// 无需中心服务器，消息指数级覆盖全网
// 去重避免消息无限循环`,

txlife:`wallet.sign(tx)
  -> mempool.wait()                   // 等待打包
  -> validator.verify(tx)             // 校验签名/余额/nonce
  -> includedInBlock(tx)              // 进入区块
  -> block.confirmed()                // 广播并确认
  -> confirmations++ (每出一个块)

// 每一步都可能失败或延迟，确认数是安全缓冲`,

gas:`baseFee = adjustByCongestion(lastBlock)   // 随拥堵升降
priorityFee = tx.tip
effectiveGas = baseFee + priorityFee
if effectiveGas < minAccept: wait()    // 出价低就排队

// EIP-1559: baseFee 销毁，tip 给打包者
// 费用市场让有限的区块空间分配给愿付高价者`,

propagate:`onReceiveBlock(b):
    if validate(b):
        relay(neighbors, b)            // 立即转发给邻居
latency ≈ blockSize / bandwidth + hops

// 传播越慢 → 不同节点看到不同头 → 孤块率上升
// 大区块提高吞吐但牺牲传播速度和去中心化`,

sync:`newNode:
    for block in chain from genesis:
        replay(block.txs)              // 逐笔重放交易
        verifyStateRoot(block)         // 与区块头承诺比对
    assert localState == networkState

// 信任最小化：自己算一遍，不信别人给的结论
// 状态同步 = 重放历史 + 校验承诺`,

statetable:`state = { accounts: {...} }
onTx(tx):
    newState = apply(state, tx)        // 状态转移函数
    if valid(tx): state = newState
stateRoot = merkleRoot(state)          // 世界状态的指纹

// 区块链 = 状态转移序列 + 每步的状态承诺
// 同样初始状态 + 同样交易 → 同样最终状态`,

bytecode:`pc = 0; stack = []; gas = limit
while pc < len(code):
    op = code[pc]
    stack = execute(op, stack)         // 压栈/弹栈/运算
    gas -= cost(op)
    if gas < 0: revert()               // gas 耗尽回滚
    pc++

// 确定性执行：同输入 → 同输出 → 全网一致
// 单步调试可看到栈和存储如何变化`,

reentrancy:`function withdraw():
    require(bal[msg.sender] > 0)
    msg.sender.call{value: bal}()      // 外部调用 ← 攻击点
    bal[msg.sender] = 0                // 太晚！重入时还没清零

// 修复：Checks-Effects-Interactions
function withdrawSafe():
    bal[msg.sender] = 0                // 先改状态
    msg.sender.call{value: amount}()   // 再外部调用`,

logs:`emit Transfer(from, to, amount)    // 写入交易收据（日志）
// 日志不进状态树，前端靠 topic 过滤检索
filter = { address: token, topics: [TRANSFER] }
events = query(filter, fromBlock, toBlock)

// 日志便宜，是链上状态 → 链下应用的桥梁
// 合约自己读不到日志，仅供外部观察者`,

oracle:`raw   = feed.latestAnswer()            // 外部喂价
price = median([feedA, feedB, feedC])  // 多源取中位数
index = TWAP(price, window)            // 时间平滑，抗插针
mark  = index + fundingAdjustment
assert fresh(feed.updatedAt)           // 拒绝过期喂价

// 预言机是链上链下的信任边界
// 单点喂价 = 单点故障 = 操纵入口`,

amm:`// 恒定乘积不变量
x * y = k
dx = inputAmount
dy = y - k / (x + dx)                  // 实际输出量
price = y / x
slippage = f(dx / x)                   // 输入占比越大滑点越高

// 曲线越平缓，滑点越小
// 没有对手盘，价格由公式和储备决定`,

liquidity:`pool = { x: ETH, y: USDC }
price = y / x
addLiquidity(dx, dy):
    assert dx/dy ≈ x/y                // 按当前储备比例
    mint LP ∝ sqrt(dx * dy)            // 份额证明

// 交易改变储备 → 价格沿曲线自动滑动
// LP 赚取手续费，承担无常损失`,

liquidation:`ratio = collateralValue / debtValue
if ratio < MCR:                        // 跌破维持保证金率
    close(position)                    // 强制平仓
    penalty = collateral * BONUS       // 清算人奖励

// 清算在资不抵债前平掉仓位
// 奖励驱动外部清算人主动维护系统健康`,

leverage:`size = collateral * leverage          // 名义仓位
pnl  = (exit - entry) * size / entry
ROE  = pnl / collateral                 // 收益率放大 leverage 倍
if abs(priceMove) > 1 / leverage:
    collateral <= 0                     // 爆仓

// 杠杆放大收益也放大亏损
// 20 倍杠杆下反向 5% 即归零`,

indexprice:`index = weightedMedian([pxA, pxB, pxC, ...])   // 多交易所加权
mark  = index + premium                         // 加资金费偏移
assert deviation(mark, index) < LIMIT           // 偏离保护/熔断

// 清算用 mark 而非最新成交价 → 抗插针操纵
// 单源价格可被砸盘，多源中位数难操纵`,

funding:`premium = (mark - index) / index
rate = clamp(premium, -CAP, CAP)       // 限幅防失控
if rate > 0: longs pay shorts          // 多头拥挤
else:        shorts pay longs          // 空头拥挤

// 每 8 小时结算，促使价格回归现货
// 累计费率 + 个人快照 → O(1) 结算`,

liquidationengine:`if marginRatio < MCR:
    deficit = debt - collateralValue
    if deficit > 0:
        insuranceFund -= deficit       // 先由保险基金填补
        if insuranceFund < 0:
            autoDeleverage(profitable) // ADL：削盈利仓位

// 层层兜底：保险基金 → ADL → 系统存活
// 保险基金来自手续费和清算罚金`
};

var STEPS=[];
CHAPTERS.forEach(function(ch){
ch.items.forEach(function(key){
var ex=E[key];if(!ex)return;
var quiz=ex.quiz||{q:'',o:[],a:0,e:''};
var check='<b>'+quiz.q+'</b><br>答案：'+String.fromCharCode(65+quiz.a)+'. '+(quiz.o[quiz.a]||'')+'<br>'+(quiz.e||'');
STEPS.push({
id:'t_'+key, phase:ch.name, title:keyTitle(key),
file:'原理 · '+key, goal:ex.lead,
code:PSEUDO[key]||'// 暂无伪代码',
points:ex.secs||[], note:ex.note||'', check:check
});
});
});
function keyTitle(k){var map={
hash:'哈希雪崩',funnel:'单向漏斗',signature:'数字签名',merkle:'Merkle 汇聚',channel:'加密信道',
mempool:'交易池',chain:'哈希链余辉',nonce:'Nonce 搜索',doublespend:'双花拦截',timestamp:'时间戳排序',
consensus:'共识收敛',pow:'PoW 算力竞赛',pos:'PoS 质押权重',fork:'分叉与最长链',attack51:'51% 攻击',finality:'最终性',
p2p:'P2P 广播',txlife:'交易生命周期',gas:'Gas 市场',propagate:'区块传播',sync:'状态同步',
statetable:'状态机',bytecode:'字节码执行',reentrancy:'重入攻击',logs:'事件日志',oracle:'预言机注入',
amm:'AMM 曲面',liquidity:'流动性池',liquidation:'抵押清算',leverage:'保证金杠杆',indexprice:'指数与标记价',funding:'资金费率',liquidationengine:'强平与保险基金'};
return map[k]||k;}

global.TheoryCourse={steps:STEPS};
})(window);
