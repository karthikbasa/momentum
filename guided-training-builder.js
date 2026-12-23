// MOMENTUM guided training builder
(function () {
  const byId = id => document.getElementById(id);
  let templates = [];
  let selectedTemplate = null;
  const context = () => window.MomentumBuilderContext || {};
  const dbClient = () => context().db;
  const currentUser = () => context().getUser?.();
  const currentProgram = () => context().getActiveProgram?.();

  const styles = [
    ['strength','Strength training'],
    ['hiit','HIIT'],
    ['dance','Dance fitness'],
    ['cardio','Cardio'],
    ['mobility','Yoga & mobility'],
    ['mixed','Mixed training']
  ];

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function mount() {
    const host = byId('guidedTrainingBuilder');
    if (!host || host.dataset.mounted) return;
    host.dataset.mounted = 'true';
    host.innerHTML = `
      <div id="gtSavedPlan"></div><div id="gtBuilderSetup"><div class="dayrow"><div><h2>Build your training plan</h2><p class="small">Choose a training style and we'll suggest a structure that fits your week.</p></div><span class="pill">Guided setup</span></div>
      <div class="grid">
        <div class="span-6 field"><label for="gtStyle">Training style</label><select id="gtStyle">${styles.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></div>
        <div class="span-6 field"><label for="gtDays">Days available per week</label><select id="gtDays"><option value="2">2 days</option><option value="3" selected>3 days</option><option value="4">4 days</option><option value="5">5 days</option><option value="6">6 days</option></select></div>
        <div class="span-4 field"><label for="gtExperience">Experience</label><select id="gtExperience"><option value="beginner">Beginner</option><option value="intermediate" selected>Intermediate</option><option value="advanced">Advanced</option></select></div>
        <div class="span-4 field"><label for="gtEquipment">Equipment</label><select id="gtEquipment"><option value="gym">Full gym</option><option value="dumbbells">Dumbbells</option><option value="home">Home equipment</option><option value="bodyweight">Bodyweight</option><option value="any">Any</option></select></div>
        <div class="span-4 field"><label for="gtDuration">Session duration</label><select id="gtDuration"><option value="30">30 minutes</option><option value="45" selected>45 minutes</option><option value="60">60 minutes</option><option value="90">90 minutes</option></select></div>
      </div>
      <div class="actions"><button class="primary" id="gtFind">Find suitable plans</button></div>
      <div id="gtResults" style="margin-top:16px"></div>
      <div id="gtPreview" style="margin-top:16px"></div>
      <p class="small" id="gtStatus" aria-live="polite"></p></div>`;
    byId('gtFind').addEventListener('click', showMatches);
    loadTemplates();
    loadSavedPlan();
  }

  async function loadTemplates() {
    const { data, error } = await dbClient().from('training_plan_templates')
      .select('id,name,description,template_data').eq('is_active', true).order('name');
    if (error) {
      byId('gtStatus').textContent = 'Could not load training templates: ' + error.message;
      return;
    }
    templates = data || [];
    showMatches();
  }

  function score(template, style, days, experience, equipment, duration) {
    const d = template.template_data || {};
    if (d.style !== style) return -100;
    let value = 0;
    value += Math.abs(Number(d.days_per_week || 3) - days) * -4;
    if (d.experience && d.experience !== experience && d.experience !== 'all') value -= 2;
    if (d.equipment && d.equipment !== 'any' && equipment !== 'any' && d.equipment !== equipment) value -= 3;
    value += Math.max(-3, 3 - Math.ceil(Math.abs(Number(d.session_minutes || 45) - duration) / 15));
    return value;
  }

  function showMatches() {
    if (!byId('gtResults')) return;
    const style = byId('gtStyle').value;
    const days = Number(byId('gtDays').value);
    const experience = byId('gtExperience').value;
    const equipment = byId('gtEquipment').value;
    const duration = Number(byId('gtDuration').value);
    const matches = templates.map(t => ({...t, score:score(t,style,days,experience,equipment,duration)}))
      .filter(t => t.score > -50).sort((a,b)=>b.score-a.score);
    byId('gtResults').innerHTML = matches.length ? matches.map(t => `
      <div class="meal">
        <div class="meal-head"><div><h3>${esc(t.name)}</h3><p class="small">${esc(t.description || '')}</p></div><button class="secondary" data-template="${t.id}">Preview</button></div>
        <p class="small">${esc(t.template_data.days_per_week)} sessions/week · ${esc(t.template_data.session_minutes)} min · ${esc(t.template_data.experience || 'All levels')}</p>
      </div>`).join('') : '<div class="notice">No matching templates yet. Try a different number of days or equipment option.</div>';
    byId('gtResults').querySelectorAll('[data-template]').forEach(b => b.addEventListener('click',()=>preview(b.dataset.template)));
  }

  function preview(id) {
    selectedTemplate = templates.find(t=>t.id===id);
    if (!selectedTemplate) return;
    const d = selectedTemplate.template_data || {};
    byId('gtPreview').innerHTML = `
      <div class="card" style="background:#fafbf9">
        <h3>Plan preview · ${esc(selectedTemplate.name)}</h3>
        <p class="small">${esc(selectedTemplate.description || '')}</p>
        ${(d.days || []).map(day=>`
          <div class="meal"><div class="meal-head"><b>${esc(day.name)}</b><span class="pill">${esc(day.session_type || 'Training')}</span></div>
          <p class="small">${esc(day.duration_minutes || d.session_minutes)} minutes</p>
          <ul>${(day.exercises || []).map(ex=>`<li>${esc(ex.name)} · ${ex.sets ? esc(ex.sets)+' sets' : ''} ${esc(ex.reps || '')}</li>`).join('')}</ul>
        </div>`).join('')}
        <div class="actions"><button class="primary" id="gtApply">Use this plan for this programme</button></div>
      </div>`;
    byId('gtApply').addEventListener('click', applyTemplate);
  }

  async function loadSavedPlan() {
    const user = currentUser();
    const program = currentProgram();
    if (!user || !program || !byId('gtSavedPlan')) return false;
    const { data: plan, error } = await dbClient().from('training_plans')
      .select('id,name,description,notes').eq('owner_id',user.id).eq('program_id',program.id)
      .limit(1).maybeSingle();
    if (error) {
      byId('gtSavedPlan').innerHTML = '<div class="notice">Could not load saved training plan: ' + esc(error.message) + '</div>';
      return false;
    }
    if (!plan) {
      byId('gtSavedPlan').innerHTML = '';
      byId('gtBuilderSetup').classList.remove('hidden');
      return true;
    }
    const { data: days, error: dayError } = await dbClient().from('workout_days')
      .select('id,name,session_type,duration_minutes,sort_order')
      .eq('owner_id',user.id).eq('program_id',program.id).eq('training_plan_id',plan.id)
      .order('sort_order');
    if (dayError) throw dayError;
    const dayIds = (days || []).map(d=>d.id);
    let exercises = [];
    if (dayIds.length) {
      const { data, error: exerciseError } = await dbClient().from('exercises')
        .select('workout_day_id,name,sets,reps,duration_seconds,sort_order')
        .eq('owner_id',user.id).eq('program_id',program.id).in('workout_day_id',dayIds)
        .order('sort_order');
      if (exerciseError) throw exerciseError;
      exercises = data || [];
    }
    byId('gtBuilderSetup').classList.add('hidden');
    byId('gtSavedPlan').innerHTML = `
      <div class="dayrow"><div><h2>Your training plan</h2><p class="small">Saved to this programme · ${esc(program.name)}</p></div><span class="pill">Saved</span></div>
      <h3>${esc(plan.name)}</h3><p class="small">${esc(plan.description || '')}</p>
      ${(days || []).map(day=>`
        <div class="meal"><div class="meal-head"><b>${esc(day.name)}</b><span class="pill">${esc(day.session_type || 'Training')} · ${esc(day.duration_minutes || '—')} min</span></div>
        <ul>${exercises.filter(ex=>ex.workout_day_id===day.id).map(ex=>`<li>${esc(ex.name)} · ${ex.sets ? esc(ex.sets)+' sets' : ''} ${esc(ex.reps || (ex.duration_seconds ? ex.duration_seconds+' sec' : ''))}</li>`).join('')}</ul></div>`).join('')}
      <p class="small">Your plan is stored independently for this programme. Plan editing and replacement controls are coming in the next step.</p>`;
    return true;
  }

  async function applyTemplate() {
    const user = currentUser();
    const activeProgram = currentProgram();
    if (!user || !activeProgram || !selectedTemplate) {
      byId('gtStatus').textContent = 'Sign in and select a programme first.';
      return;
    }
    const button = byId('gtApply');
    button.disabled = true;
    byId('gtStatus').textContent = 'Creating your programme-specific training plan…';
    try {
      const { data: existing, error: lookupError } = await dbClient().from('training_plans')
        .select('id').eq('owner_id',user.id).eq('program_id',activeProgram.id).limit(1).maybeSingle();
      if (lookupError) throw lookupError;
      if (existing) throw new Error('This programme already has a structured training plan. Editing or replacing an existing plan will be added in the next builder step; your current plan has not been changed.');
      const d = selectedTemplate.template_data || {};
      const { data: plan, error: planError } = await dbClient().from('training_plans').insert({
        owner_id:user.id, program_id:activeProgram.id, name:selectedTemplate.name,
        description:selectedTemplate.description || '', notes:'Created from a Momentum training template. This is an independent programme copy.'
      }).select('id').single();
      if (planError) throw planError;
      for (let i=0; i<(d.days || []).length; i++) {
        const day = d.days[i];
        const { data: workout, error: dayError } = await dbClient().from('workout_days').insert({
          owner_id:user.id, program_id:activeProgram.id, training_plan_id:plan.id,
          name:day.name, day_of_week:day.day_of_week ?? null, session_type:day.session_type || 'training',
          duration_minutes:day.duration_minutes || d.session_minutes || 45,
          sort_order:i+1, notes:day.notes || ''
        }).select('id').single();
        if (dayError) throw dayError;
        const rows = (day.exercises || []).map((ex,j)=>({
          owner_id:user.id, program_id:activeProgram.id, workout_day_id:workout.id,
          name:ex.name, sets:ex.sets ?? null, reps:ex.reps ?? null,
          duration_seconds:ex.duration_seconds ?? null, rest_seconds:ex.rest_seconds ?? null,
          notes:ex.notes || '', sort_order:j+1
        }));
        if (rows.length) {
          const { error: exerciseError } = await dbClient().from('exercises').insert(rows);
          if (exerciseError) throw exerciseError;
        }
      }
      byId('gtStatus').textContent = 'Training plan saved to ' + activeProgram.name + '.';
      await loadSavedPlan();
    } catch (error) {
      byId('gtStatus').textContent = error.message || 'Could not create the training plan.';
      button.disabled = false;
    }
  }

  window.addEventListener('momentum:program-ready', () => { loadSavedPlan().catch(error => { if (byId('gtSavedPlan')) byId('gtSavedPlan').innerHTML = '<div class="notice">Could not load saved plan: ' + esc(error.message) + '</div>'; }); });
  document.addEventListener('DOMContentLoaded', mount);
  const originalInit = window.initDashboard;
  // initDashboard is a top-level lexical function in the parent page; mount once dashboard exists.
  const wait = setInterval(() => {
    if (byId('appShell') && !byId('appShell').classList.contains('hidden')) {
      mount();
      clearInterval(wait);
    }
  }, 300);
})();