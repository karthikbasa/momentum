// MOMENTUM guided training builder
(function () {
  const byId = id => document.getElementById(id);
  let templates = [];
  let selectedTemplate = null;
  let changingPlan = false;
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

  function humanize(value) {
    return String(value ?? '').replace(/[_-]+/g, ' ').replace(/\\b\\w/g, ch => ch.toUpperCase());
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
        .select('id,workout_day_id,name,sets,reps,duration_seconds,rest_seconds,notes,sort_order')
        .eq('owner_id',user.id).eq('program_id',program.id).in('workout_day_id',dayIds)
        .order('sort_order');
      if (exerciseError) throw exerciseError;
      exercises = data || [];
    }
    changingPlan = false;
    byId('gtBuilderSetup').classList.add('hidden');
    renderSavedPlanView(plan, days || [], exercises, program);
    return true;
  }


  function renderSavedPlanView(plan, days, exercises, program) {
    const host = byId('gtSavedPlan');
    host.innerHTML = `
      <div class="dayrow"><div><h2>Your training plan</h2><p class="small">Programme · ${esc(program.name)}</p></div><div class="actions"><button class="secondary" type="button" id="gtEditPlan">Edit plan</button><button class="secondary" type="button" id="gtChangePlan">Change plan</button></div></div>
      <h3>${esc(plan.name)}</h3><p class="small">${esc(plan.description || '')}</p>
      ${days.map(day => `
        <section class="meal">
          <div class="meal-head"><b>${esc(day.name)}</b><span class="pill">${esc(humanize(day.session_type || 'Training'))} · ${esc(day.duration_minutes || '—')} min</span></div>
          <ul>${exercises.filter(ex => ex.workout_day_id === day.id).map(ex => `<li>${esc(ex.name)} · ${ex.sets != null ? esc(ex.sets)+' sets' : ''} ${esc(ex.reps || (ex.duration_seconds ? ex.duration_seconds+' sec' : ''))}${ex.notes ? ' — '+esc(ex.notes) : ''}</li>`).join('')}</ul>
        </section>`).join('')}
      <p class="small">Your saved plan is programme-specific. Edit its details or choose a different template when your routine changes.</p>`;
    byId('gtEditPlan').addEventListener('click', () => renderSavedPlanEditor(plan, days, exercises, program));
    byId('gtChangePlan').addEventListener('click', () => {
      changingPlan = true;
      byId('gtSavedPlan').innerHTML = '';
      byId('gtBuilderSetup').classList.remove('hidden');
      byId('gtStatus').textContent = 'Choose a new template. Your current plan will remain unchanged until you confirm the replacement.';
      byId('gtFind').insertAdjacentHTML('afterend','<button class="secondary" type="button" id="gtCancelChange" style="margin-left:8px">Keep current plan</button>');
      byId('gtCancelChange').addEventListener('click', () => loadSavedPlan());
      showMatches();
    });
  }

  function renderSavedPlanEditor(plan, days, exercises, program) {
    const host = byId('gtSavedPlan');
    host.innerHTML = `
      <div class="dayrow"><div><h2>Your training plan</h2><p class="small">Saved to this programme · ${esc(program.name)}</p></div><span class="pill">Saved</span></div>
      <div class="field"><label for="gtPlanName">Plan name</label><input id="gtPlanName" value="${esc(plan.name)}"></div>
      <div class="field"><label for="gtPlanDescription">Description</label><textarea id="gtPlanDescription">${esc(plan.description || '')}</textarea></div>
      <div id="gtEditorDays">${days.map((day, index) => `
        <section class="meal" data-day-id="${day.id}">
          <div class="grid">
            <div class="span-6 field"><label>Workout day</label><input data-day-name value="${esc(day.name)}"></div>
            <div class="span-6 field"><label>Session type</label><input data-day-type value="${esc(day.session_type || 'training')}"></div>
            <div class="span-4 field"><label>Duration (minutes)</label><input data-day-duration type="number" min="1" value="${esc(day.duration_minutes || 45)}"></div>
          </div>
          <div class="dayrow"><h3>Exercises</h3><button class="secondary" type="button" data-add-exercise>Add exercise</button></div>
          <div data-exercises>${exercises.filter(ex=>ex.workout_day_id===day.id).map(ex=>exerciseEditorRow(ex)).join('')}</div>
          <div class="actions"><button class="danger" type="button" data-delete-day>Remove workout day</button></div>
        </section>`).join('')}</div>
      <div class="actions"><button class="secondary" type="button" id="gtCancelEdits">Cancel</button><button class="secondary" type="button" id="gtAddDay">Add workout day</button><button class="primary" type="button" id="gtSaveEdits">Save changes</button></div>
      <p class="small">Changes are saved to this programme only. Removing a day also removes its exercises.</p>
      <p class="small" id="gtEditStatus" aria-live="polite"></p>`;
    host.querySelectorAll('[data-add-exercise]').forEach(button => button.addEventListener('click', () => {
      const list = button.closest('[data-day-id]').querySelector('[data-exercises]');
      list.insertAdjacentHTML('beforeend', exerciseEditorRow({name:'',sets:3,reps:'8-12',duration_seconds:null,rest_seconds:60,notes:''}));
      list.lastElementChild.querySelector('[data-remove-exercise]').addEventListener('click', event => event.currentTarget.closest('[data-exercise-row]').remove());
    }));
    host.querySelectorAll('[data-delete-day]').forEach(button => button.addEventListener('click', () => {
      if (confirm('Remove this workout day and all its exercises?')) button.closest('[data-day-id]').remove();
    }));
    host.querySelectorAll('[data-remove-exercise]').forEach(button => button.addEventListener('click', () => button.closest('[data-exercise-row]').remove()));
    byId('gtAddDay').addEventListener('click', () => {
      const id = 'new-' + Math.random().toString(36).slice(2);
      byId('gtEditorDays').insertAdjacentHTML('beforeend', `
        <section class="meal" data-day-id="${id}">
          <div class="grid">
            <div class="span-6 field"><label>Workout day</label><input data-day-name value="New workout day"></div>
            <div class="span-6 field"><label>Session type</label><input data-day-type value="training"></div>
            <div class="span-4 field"><label>Duration (minutes)</label><input data-day-duration type="number" min="1" value="45"></div>
          </div>
          <div class="dayrow"><h3>Exercises</h3><button class="secondary" type="button" data-add-exercise>Add exercise</button></div>
          <div data-exercises></div><div class="actions"><button class="danger" type="button" data-delete-day>Remove workout day</button></div>
        </section>`);
      const section = byId('gtEditorDays').lastElementChild;
      section.querySelector('[data-add-exercise]').addEventListener('click', () => {
        const list=section.querySelector('[data-exercises]');
        list.insertAdjacentHTML('beforeend', exerciseEditorRow({name:'',sets:3,reps:'8-12',rest_seconds:60}));
        list.lastElementChild.querySelector('[data-remove-exercise]').addEventListener('click', event => event.currentTarget.closest('[data-exercise-row]').remove());
      });
      section.querySelector('[data-delete-day]').addEventListener('click', () => { if(confirm('Remove this workout day and all its exercises?')) section.remove(); });
    });
    byId('gtCancelEdits').addEventListener('click', () => renderSavedPlanView(plan, days, exercises, program));
    byId('gtSaveEdits').addEventListener('click', () => savePlanEdits(plan.id, days, program));
  }

  function exerciseEditorRow(ex) {
    return `<div class="meal" data-exercise-row data-exercise-id="${esc(ex.id || '')}">
      <div class="grid">
        <div class="span-6 field"><label>Exercise</label><input data-ex-name value="${esc(ex.name)}"></div>
        <div class="span-3 field"><label>Sets</label><input data-ex-sets type="number" min="0" value="${esc(ex.sets ?? '')}"></div>
        <div class="span-3 field"><label>Reps</label><input data-ex-reps value="${esc(ex.reps ?? '')}"></div>
        <div class="span-3 field"><label>Duration (seconds)</label><input data-ex-duration type="number" min="0" value="${esc(ex.duration_seconds ?? '')}"></div>
        <div class="span-3 field"><label>Rest (seconds)</label><input data-ex-rest type="number" min="0" value="${esc(ex.rest_seconds ?? '')}"></div>
        <div class="span-6 field"><label>Notes</label><input data-ex-notes value="${esc(ex.notes || '')}"></div>
      </div><button class="danger" type="button" data-remove-exercise>Remove exercise</button>
    </div>`;
  }

  async function savePlanEdits(planId, originalDays, program) {
    const user = currentUser();
    const status = byId('gtEditStatus');
    const button = byId('gtSaveEdits');
    if (!user || !program) return;
    if (!byId('gtPlanName').value.trim()) {
      status.textContent='Enter a plan name before saving.';
      return;
    }
    button.disabled = true;
    status.textContent = 'Saving changes…';
    try {
      const {error:planError} = await dbClient().from('training_plans').update({
        name:byId('gtPlanName').value.trim(),
        description:byId('gtPlanDescription').value.trim(),
        updated_at:new Date().toISOString()
      }).eq('id',planId).eq('owner_id',user.id).eq('program_id',program.id);
      if (planError) throw planError;
      const sections = [...byId('gtEditorDays').querySelectorAll('[data-day-id]')];
      const retainedIds = sections.map(section=>section.dataset.dayId).filter(id=>!id.startsWith('new-'));
      for (const oldDay of originalDays) {
        if (!retainedIds.includes(oldDay.id)) {
          const {error} = await dbClient().from('exercises').delete().eq('owner_id',user.id).eq('program_id',program.id).eq('workout_day_id',oldDay.id);
          if (error) throw error;
          const {error:dayDeleteError} = await dbClient().from('workout_days').delete().eq('id',oldDay.id).eq('owner_id',user.id).eq('program_id',program.id);
          if (dayDeleteError) throw dayDeleteError;
        }
      }
      for (let i=0;i<sections.length;i++) {
        const section=sections[i], dayId=section.dataset.dayId;
        const dayPayload={
          name:section.querySelector('[data-day-name]').value.trim() || 'Workout day',
          session_type:section.querySelector('[data-day-type]').value.trim() || 'training',
          duration_minutes:Number(section.querySelector('[data-day-duration]').value)||45,
          sort_order:i+1, updated_at:new Date().toISOString()
        };
        let actualDayId=dayId;
        if (dayId.startsWith('new-')) {
          const {data,error}=await dbClient().from('workout_days').insert({
            ...dayPayload,owner_id:user.id,program_id:program.id,training_plan_id:planId
          }).select('id').single();
          if(error) throw error;
          actualDayId=data.id;
        } else {
          const {error}=await dbClient().from('workout_days').update(dayPayload)
            .eq('id',dayId).eq('owner_id',user.id).eq('program_id',program.id);
          if(error) throw error;
        }
        const rows=[...section.querySelectorAll('[data-exercise-row]')];
        const keptExerciseIds=rows.map(row=>row.dataset.exerciseId).filter(Boolean);
        const {data:existingExercises,error:fetchError}=await dbClient().from('exercises').select('id')
          .eq('owner_id',user.id).eq('program_id',program.id).eq('workout_day_id',actualDayId);
        if(fetchError) throw fetchError;
        for(const existing of existingExercises||[]) if(!keptExerciseIds.includes(existing.id)) {
          const {error}=await dbClient().from('exercises').delete().eq('id',existing.id).eq('owner_id',user.id).eq('program_id',program.id);
          if(error) throw error;
        }
        for(let j=0;j<rows.length;j++) {
          const row=rows[j];
          const value=selector=>row.querySelector(selector).value;
          const payload={
            name:value('[data-ex-name]').trim() || 'Exercise',
            sets:value('[data-ex-sets]')===''?null:Number(value('[data-ex-sets]')),
            reps:value('[data-ex-reps]').trim() || null,
            duration_seconds:value('[data-ex-duration]')===''?null:Number(value('[data-ex-duration]')),
            rest_seconds:value('[data-ex-rest]')===''?null:Number(value('[data-ex-rest]')),
            notes:value('[data-ex-notes]').trim(),sort_order:j+1,updated_at:new Date().toISOString()
          };
          const exerciseId=row.dataset.exerciseId;
          const result=exerciseId
            ? await dbClient().from('exercises').update(payload).eq('id',exerciseId).eq('owner_id',user.id).eq('program_id',program.id)
            : await dbClient().from('exercises').insert({...payload,owner_id:user.id,program_id:program.id,workout_day_id:actualDayId});
          if(result.error) throw result.error;
        }
      }
      status.textContent='Training plan changes saved.';
      await loadSavedPlan();
    } catch(error) {
      status.textContent='Save incomplete: '+(error.message||'Please try again.');
      button.disabled=false;
    }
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
      if (existing && !changingPlan) throw new Error('A training plan already exists. Use Change plan from the saved plan view.');
      if (existing && !confirm('Replace the current training plan with "' + selectedTemplate.name + '"? This removes its current workout days and exercise list. Continue?')) {
        button.disabled = false;
        byId('gtStatus').textContent = 'Your current plan was kept.';
        return;
      }
      const d = selectedTemplate.template_data || {};
      let plan;
      if (existing) {
        const {data:oldDays,error:oldDaysError}=await dbClient().from('workout_days').select('id')
          .eq('owner_id',user.id).eq('program_id',activeProgram.id).eq('training_plan_id',existing.id);
        if(oldDaysError) throw oldDaysError;
        const oldIds=(oldDays||[]).map(day=>day.id);
        if(oldIds.length) {
          const {error:deleteExercisesError}=await dbClient().from('exercises').delete()
            .eq('owner_id',user.id).eq('program_id',activeProgram.id).in('workout_day_id',oldIds);
          if(deleteExercisesError) throw deleteExercisesError;
          const {error:deleteDaysError}=await dbClient().from('workout_days').delete()
            .eq('owner_id',user.id).eq('program_id',activeProgram.id).in('id',oldIds);
          if(deleteDaysError) throw deleteDaysError;
        }
        const {data:updatedPlan,error:planError}=await dbClient().from('training_plans').update({
          name:selectedTemplate.name,description:selectedTemplate.description||'',
          notes:'Replaced from a Momentum training template.',updated_at:new Date().toISOString()
        }).eq('id',existing.id).eq('owner_id',user.id).eq('program_id',activeProgram.id).select('id').single();
        if(planError) throw planError;
        plan=updatedPlan;
      } else {
        const { data:createdPlan, error:planError } = await dbClient().from('training_plans').insert({
          owner_id:user.id, program_id:activeProgram.id, name:selectedTemplate.name,
          description:selectedTemplate.description || '', notes:'Created from a Momentum training template. This is an independent programme copy.'
        }).select('id').single();
        if (planError) throw planError;
        plan=createdPlan;
      }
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
      changingPlan = false;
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