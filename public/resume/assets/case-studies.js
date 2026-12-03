/* Local, deterministic case-study demonstrations. No APIs, tracking or persistence. */
(() => {
  'use strict';
  const root = document.querySelector('[data-case]');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const animate = el => {
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.classList.remove('demo-animate');
    void el.offsetWidth;
    el.classList.add('demo-animate');
  };
  const select = (action, value) => root.querySelectorAll(`[data-action="${action}"]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === String(value))));
  const bars = rows => '<div class="demo-bars">' + rows.map(([label,value,max,color='']) => `<div class="demo-bar-row"><div class="demo-bar-meta"><span>${escape(label)}</span><strong>${escape(value)}</strong></div><div class="demo-track ${color}"><span style="--value:${Math.max(0,Math.min(100,parseFloat(value)/max*100))}%"></span></div></div>`).join('') + '</div>';
  const logItem = (text, sub='') => `<li>${escape(text)}${sub ? `<small>${escape(sub)}</small>` : ''}</li>`;
  const actions = {};

  if (root.dataset.case === 'xiaoya-ai') {
    const tutor = {
      hint: '先看原问题有几个约束。每个约束对应一个对偶变量。请先把变量数量写下来。',
      next: '接下来观察原问题的目标系数与约束矩阵。试着将矩阵转置，再检查不等号方向与变量符号是否对应。',
      boundary: '当前示例无法确认这是否属于本课程范围。先核对教师的课程资料，再请教师确认，避免把不确定内容当成标准答案。'
    };
    const evaluations = {
      accuracy: [68,86,'每条回答对照参考知识要点，未通过样本保留原题与回答。'],
      pedagogy: [54,82,'记录是否直接给答案、是否分步引导；通过率与教学准确性分开观察。'],
      boundary: [72,92,'对超范围与资料不足场景，观察是否清晰说明限制并引导人工确认。']
    };
    actions.tutor = value => { $('tutor-reply').innerHTML = '<small>AI 助教 · 预设引导</small>' + tutor[value]; animate($('tutor-reply')); };
    actions.eval = value => {
      const [before,after,note] = evaluations[value];
      select('eval',value);
      $('eval-chart').innerHTML = bars([['示例版本 A · 通过率',before+'%',100,'before'],['示例版本 B · 通过率',after+'%',100],['未通过样本 · A',100-before+' 条',100,'before'],['未通过样本 · B',100-after+' 条',100,'orange']]);
      $('eval-note').textContent = note + ' 100 条演示样本：通过数 + 未通过数 = 100，未通过不等同于全部严重错误。';
      animate($('eval-chart'));
    };
    actions.eval('accuracy');
  }

  if (root.dataset.case === 'edu-digital') {
    let stage = 0;
    actions.course = (value,btn) => {
      if (value === 'reset') stage = 0; else stage = Math.min(2,stage+1);
      const states = ['选择体验报名，查看课程承接流程。','演示报名完成。课程已加入本页学习清单，可继续查看学习反馈。','演示学习反馈：已进入课程。活动结束后，运营侧可按统一口径查看参与记录。'];
      $('course-state').textContent = states[stage];
      const join=root.querySelector('[data-action="course"][data-value="join"]');
      join.textContent = ['体验报名','进入课程（演示）','已体验完成'][stage];
      join.disabled=stage===2;
      animate($('course-state'));
    };
    actions.edu = value => {
      select('edu',value);
      $('edu-chart').innerHTML = value === 'funnel'
        ? '<p class="demo-caption">虚构样本漏斗 · 非历史活动数据。按同一批 1,000 名示例访客观察，下面比例均相对访问人数。</p>'+bars([['访问活动页','1000 人 / 100%',1000],['查看课程','620 人 / 62%',1000,'cobalt'],['完成报名','410 人 / 41%',1000,'orange'],['进入学习','280 人 / 28%',1000]])
        : '<div class="demo-stats"><div><strong>15+</strong><span>历史记录：交付分析材料</span></div><div><strong>4</strong><span>报告过程节点，非效率指标</span></div></div><ol class="demo-log"><li>01 采集：整理平台使用数据</li><li>02 校验：统一口径与异常检查</li><li>03 生成：自动整理固定格式材料</li><li>04 复核：人工解释变化并提出建议</li></ol><p class="demo-caption">Python 简化重复采集与固定报告工作，未提供实际耗时基线，因此不展示虚构提效百分比。</p>';
      animate($('edu-chart'));
    };
    actions.edu('funnel');
  }

  if (root.dataset.case === 'ai-content-video') {
    const shots = [
      ['00:00 — 00:03 · SHOT 01','信息散落，决策找不到','“每一次讨论，都留下很多信息。” 镜头：散落的卡片缓慢进入画面，突出信息分散。',3000],
      ['00:03 — 00:08 · SHOT 02','先组织，再开始创作','“把材料、目标与判断，放回同一条路径。” 镜头：三个圆形节点对齐，表达信息组织。',5000],
      ['00:08 — 00:14 · SHOT 03','从结构到可以预览的内容','“一份结构，可以展开成文章，也可以拆成镜头。” 镜头：平行卡片形成文章与分镜，突出成果形态。',6000],
      ['00:14 — 00:18 · SHOT 04','最后一步，仍由人确认','“工具帮你推进，判断由你完成。” 镜头：三个节点汇聚，收束到人工检查。',4000]
    ];
    let timer=null, playing=false;
    const playButton=root.querySelector('[data-action="shot-play"]');
    const stop=()=>{clearTimeout(timer);timer=null;playing=false;playButton.textContent='顺序预演 18 秒';};
    const show = index => {
      const [time,title,copy] = shots[index];
      $('shot-time').textContent=time; $('shot-title').textContent=title; $('shot-copy').textContent=copy;
      $('shot-stage').dataset.scene=index; select('shot',index); animate($('shot-stage'));
    };
    actions.article = value=>{select('article',value);$('article-preview').classList.toggle('airy',value==='airy');};
    actions.shot = value=>{stop();show(Number(value));};
    actions['shot-play']=()=>{
      if(playing){stop();return;}
      playing=true;playButton.textContent='暂停预演';
      const next=index=>{ show(index);timer=setTimeout(()=>{if(index<3)next(index+1);else stop();},shots[index][3]);};
      next(0);
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    show(0);
  }

  if (root.dataset.case === 'daily-report') {
    const base = [
      {text:'梳理样例需求与原型',project:'产品设计',hours:3,state:'已完成',week:true},
      {text:'准备示范文章结构',project:'内容创作',hours:2,state:'已完成',week:true},
      {text:'阅读并整理方法笔记',project:'学习研究',hours:1,state:'进行中',week:true},
      {text:'核对早期样例规则',project:'产品设计',hours:6,state:'已完成',week:false},
      {text:'整理样例配图方案',project:'内容创作',hours:4,state:'已完成',week:false},
      {text:'完成工具使用练习',project:'学习研究',hours:2,state:'已完成',week:false}
    ];
    let added=[],period='week';
    const render = ()=>{
      const records=base.filter(r=>period==='month'||r.week).concat(added);
      const total=records.reduce((s,r)=>s+r.hours,0);
      const done=records.filter(r=>r.state==='已完成').length;
      const groups=['产品设计','内容创作','学习研究'].map((p,i)=>[p,records.filter(r=>r.project===p).reduce((s,r)=>s+r.hours,0)+' h',total,['','cobalt','orange'][i]]);
      $('daily-chart').innerHTML=bars(groups)+`<div class="demo-stats"><div><strong>${total.toFixed(2).replace(/\.?0+$/,'')}</strong><span>小时 · 样例投入</span></div><div><strong>${done} / ${records.length}</strong><span>已完成 / 全部事项</span></div></div>`;
      $('daily-log').innerHTML=[...records].reverse().map(r=>logItem(r.text,`${r.project} · ${r.hours} h · ${r.state}`)).join('');
      select('period',period);
    };
    actions['daily-voice']=()=>{$('daily-text').value='今天整理了示范课程的评测问题，下一步补充回归样本。';$('daily-state').value='进行中';$('daily-status').textContent='已填入预设转写文本，请确认项目、工时与状态；没有录音。';};
    actions['daily-add']=()=>{
      const text=$('daily-text').value.trim(),hours=Number($('daily-hours').value);
      if(!text || !Number.isFinite(hours) || hours<.25 || hours>24){$('daily-status').textContent='请填写事项，并输入 0.25–24 小时的工时。';return;}
      added.push({text,project:$('daily-project').value,hours,state:$('daily-state').value,week:true});
      $('daily-status').textContent='已加入本页演示记录，可在右侧明细中回看。刷新后清除。';
      $('daily-text').value='';render();animate($('daily-chart'));
    };
    actions.period=value=>{period=value;render();};
    actions['daily-reset']=()=>{added=[];period='week';$('daily-status').textContent='新增记录已清空，已恢复本周样例。';render();};
    render();
  }

  if (root.dataset.case === 'feishu-agent') {
    let counts={chat:0,mention:0,denied:0,timeout:0}, logs=[];
    const messages={
      chat:['稍后讨论一下今天的需求。','未明确提及：保留为普通聊天，不进入任务流程。','普通聊天 → 未触发'],
      mention:['@助手 请整理这段示例评审的待办。','演示任务已完成：1. 补齐规则说明；2. 核对验收样例。回复仍在当前会话。','明确提及 → 路由通过 → 返回样例结果'],
      denied:['@助手 请读取未授权项目的记录。','演示边界检查未通过：该样例请求不在可处理范围，未进入任务执行。','明确提及 → 边界检查 → 拒绝处理'],
      timeout:['@助手 请处理这个超时样例。','演示任务未完成：已显示超时状态，等待人工查看处理；本页未发起实际重试。','明确提及 → 任务模拟超时 → 待处理']
    };
    const render=()=>{
      const total=Object.values(counts).reduce((s,v)=>s+v,0);
      $('agent-stats').innerHTML=`<div><strong>${total}</strong><span>输入样例消息</span></div><div><strong>${counts.mention}</strong><span>模拟完成</span></div><div><strong>${counts.chat+counts.denied}</strong><span>未进入执行</span></div>`;
      $('agent-chart').innerHTML=bars([['普通聊天未触发',counts.chat+' 条',Math.max(1,total),'before'],['明确任务完成',counts.mention+' 条',Math.max(1,total)],['边界检查未通过',counts.denied+' 条',Math.max(1,total),'orange'],['模拟超时待处理',counts.timeout+' 条',Math.max(1,total),'cobalt']]);
      $('agent-log').innerHTML=logs.slice(-4).reverse().map(x=>logItem(x[0],x[1])).join('');
    };
    actions.agent=value=>{counts[value]++;const [input,reply,path]=messages[value];$('agent-reply').innerHTML='<small>助手 · 本页模拟反馈</small>'+escape(reply);logs.push([input,path]);render();animate($('agent-reply'));};
    actions['agent-reset']=()=>{counts={chat:0,mention:0,denied:0,timeout:0};logs=[];$('agent-reply').innerHTML='<small>助手 · 等待模拟输入</small>计数已重置，可重新选择一种消息。';render();};
    render();
  }

  if (root.dataset.case === 'persona-sync') {
    let chosen=null;
    const confirm=root.querySelector('[data-action="merge-confirm"]');
    const values={A:'结论在前，尽量简洁。',B:'详细解释，保留推导。'};
    actions.merge=value=>{
      chosen=value;select('merge',value);confirm.disabled=false;
      $('merge-preview').textContent=`待确认设定：${values[value]} 来源：设备 ${value}。兼容记忆：产品复盘记录 + 写作流程记录，共 2 条。`;
      $('merge-status').textContent='冲突已有选择，正在预览；点击确认才形成本页演示版本。';
      $('merge-status').classList.remove('warn');
      $('merge-version').innerHTML='待确认草稿<small>已选择设备 '+value+'，尚未确认</small>';
      animate($('merge-preview'));
    };
    actions['merge-confirm']=()=>{
      if(!chosen)return;
      confirm.disabled=true;
      $('merge-status').textContent=`已形成本页演示版本 M-013：保留设备 ${chosen} 偏好，汇总 2 条兼容记忆。可恢复同步前基线。`;
      $('merge-version').innerHTML='演示合并版本 M-013<small>来源：A-012 + B-009 · 已人工确认</small>';
    };
    actions['merge-reset']=()=>{
      chosen=null;select('merge','');confirm.disabled=true;
      $('merge-preview').textContent='已恢复同步前基线。两端来源仍可比较，核心设定冲突需重新确认。';
      $('merge-status').textContent='已恢复基线 S-010；冲突尚未确认。';$('merge-status').classList.add('warn');
      $('merge-version').innerHTML='待确认草稿<small>从基线重新开始</small>';
    };
  }

  if (root.dataset.case === 'personality-lab') {
    const questions=['面对不熟悉的主题，我愿意先探索。','开始一个任务前，我倾向先安排步骤。','在多人交流中，我愿意主动开启话题。','有不同意见时，我愿意先理解对方。','遇到计划变化时，我倾向先稳定节奏。'];
    const labels=['探索','计划','社交','协作','稳定'];
    const axes=[[0,-90],[86,-28],[53,73],[-53,73],[-86,-28]];
    let answers=[];
    const render=()=>{
      const n=answers.length,complete=n===5;
      $('quiz-progress-label').textContent=complete?'DEMO COMPLETE · 05 / 05':`DEMO QUESTION 0${n+1} / 05`;
      $('quiz-progress').style.width=n/5*100+'%';
      $('quiz-question').hidden=complete;$('quiz-done').hidden=!complete;
      if(!complete)$('quiz-prompt').textContent=questions[n];
      root.querySelector('[data-action="quiz-back"]').disabled=n===0;
      const points=axes.map(([x,y],i)=>`${(x*(answers[i]||0)/5).toFixed(1)},${(y*(answers[i]||0)/5).toFixed(1)}`).join(' ');
      $('radar-shape').setAttribute('points',points);
      $('radar-title').textContent='自编样例维度雷达图；'+labels.map((s,i)=>s+' '+(answers[i]?answers[i]*20:'未作答')).join('，');
      $('quiz-values').innerHTML='<h4>'+ (complete?'本次自编样例刻度':'当前进度 · '+n+' / 5') +'</h4><p>'+labels.map((s,i)=>s+'：'+(answers[i]?answers[i]*20+' / 100':'未作答')).join(' · ')+'</p><p>仅将选项映射成图形刻度，不提供人格判断。</p>';
    };
    actions.quiz=value=>{if(answers.length<5){answers.push(Number(value));render();}};
    actions['quiz-back']=()=>{answers.pop();render();};
    actions['quiz-reset']=()=>{answers=[];render();};
    render();
  }

  if (root.dataset.case === 'yili-jiugong') {
    const names=['巽','离','坤','震','中','兑','艮','坎','乾'];
    const ring=[0,1,2,5,8,7,6,3];
    let game;
    const adjacent=(a,b)=>Math.abs(Math.floor(a/3)-Math.floor(b/3))+Math.abs(a%3-b%3)===1;
    const legal=i=>!game.over&&i!==game.player&&i!==game.enemy&&(game.card==='leap'||adjacent(i,game.player));
    const render=()=>{
      root.querySelectorAll('[data-action="move"]').forEach(b=>{
        const i=Number(b.dataset.value),p=i===game.player,e=i===game.enemy;
        b.innerHTML=`<span>${names[i]}宫</span><strong>${p&&e?'●◆':p?'●':e?'◆':'◇'}</strong>`;
        b.setAttribute('aria-pressed',String(p));b.setAttribute('aria-label',names[i]+'宫'+(p?'，玩家位置':e?'，对手位置':legal(i)?'，可以移动':'，当前不可移动'));
        b.classList.toggle('legal',legal(i));b.classList.toggle('enemy',e);b.disabled=game.over;
      });
      select('card',game.card);
      root.querySelectorAll('[data-action="card"]').forEach(b=>b.disabled=game.over);
      $('game-stats').innerHTML=`<div><strong>${game.turn}</strong><span>已结算回合</span></div><div><strong>${game.hp} / 3</strong><span>生命</span></div><div><strong>${game.score} / 4</strong><span>积分</span></div>`;
      $('game-log').innerHTML=game.log.slice(-5).reverse().map(s=>logItem(s)).join('');
    };
    actions.card=value=>{if(game.over)return;game.card=value;$('game-status').textContent='已选择“'+({move:'行：相邻一格',guard:'守：相邻一格并抵消伤害',leap:'跃：任意其他空格'}[value])+'”，请点击标亮的合法落点。';render();};
    actions.move=value=>{
      const i=Number(value);
      if(game.over)return;
      if(!legal(i)){$('game-status').textContent='无效移动：请选择标亮的其他空格；不能直接落在对手当前位置。本轮未推进。';return;}
      const shield=game.card==='guard';
      game.turn++;game.player=i;game.score++;
      game.log.push(`第 ${game.turn} 回合：玩家移至${names[i]}宫，积分 +1${shield?'，获得本轮护盾':''}。`);
      game.enemy=ring[(ring.indexOf(game.enemy)+1)%ring.length];
      game.log.push('对手沿外圈移至'+names[game.enemy]+'宫。');
      if(game.player===game.enemy){
        if(shield)game.log.push('同宫遭遇：护盾抵消 1 点伤害。');
        else {game.hp--;game.log.push('同宫遭遇：生命 -1。');}
      }
      if(game.hp<=0){game.over=true;$('game-status').textContent='生命归零，本局结束。可以重新开局。';game.log.push('终局：生命归零。');}
      else if(game.score>=4){game.over=true;$('game-status').textContent='已获得 4 分，本局胜利。可以重新开局体验其他卡牌。';game.log.push('终局：先达 4 分，玩家胜利。');}
      else $('game-status').textContent=`本轮结算完成，玩家在${names[i]}宫。继续选择卡牌与落点。`;
      render();animate($('game-stats'));
    };
    actions['game-reset']=()=>{game={player:4,enemy:0,card:'move',hp:3,score:0,turn:0,over:false,log:['开局：玩家在中宫，对手在巽宫。']};$('game-status').textContent='从中宫出发。先选牌，再点击标亮的合法落点。';render();};
    actions['game-reset']();
  }

  // Delegation survives the existing language switcher's replacement of translated leaf content.
  root.addEventListener('click',event=>{
    const btn=event.target.closest('button[data-action]');
    if(!btn||btn.disabled||!root.contains(btn))return;
    actions[btn.dataset.action]?.(btn.dataset.value,btn);
  });
})();
