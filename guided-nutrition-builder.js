// MOMENTUM guided nutrition builder
(function () {
  const $ = id => document.getElementById(id);
  const ctx = () => window.MomentumBuilderContext || {};
  const db = () => ctx().db;
  const user = () => ctx().getUser?.();
  const program = () => ctx().getActiveProgram?.();
  let templates = [];
  let currentPlan = null;
  let currentMeals = [];
  let currentItems = [];
  let editing = false;
  let changingPlan = false;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const num = value => Number(value || 0);
  const fmt = value => Math.round(num(value));

  function mount() {
    const host = $('guidedNutritionBuilder');
    if (!host || host.dataset.mounted) return;
    host.dataset.mounted = 'true';
    host.innerHTML = '<div id="gnSaved"></div><div id="gnSetup"><div class="dayrow"><div><h2>Build your nutrition plan</h2><p class="small">Choose a starting structure, then customise meals and ingredients.</p></div></div><div id="gnTemplates"></div><div class="actions"><button class="secondary" id="gnBlank">Start with a blank plan</button></div><p class="small" id="gnStatus" aria-live="polite"></p></div>';
    $('gnBlank').addEventListener('click', () => openEditor(editing ? currentPlan : null, editing ? currentMeals : [], editing ? currentItems : []));
    loadTemplates();
    loadSaved();
  }

  async function loadTemplates() {
    const {data,error} = await db().from('nutrition_plan_templates').select('id,name,description,template_data').eq('is_active',true).order('name');
    if (error) { $('gnStatus').textContent = 'Could not load nutrition templates: ' + error.message; return; }
    templates = data || [];
    $('gnTemplates').innerHTML = templates.length ? templates.map(t => `<div class="meal"><div class="meal-head"><div><b>${esc(t.name)}</b><p class="small">${esc(t.description || '')}</p></div><button class="secondary" type="button" data-nutrition-template="${t.id}">Preview</button></div></div>`).join('') : '<p class="small">No starter templates yet. You can create a blank plan.</p>';
    $('gnTemplates').querySelectorAll('[data-nutrition-template]').forEach(b => b.addEventListener('click', () => previewTemplate(b.dataset.nutritionTemplate)));
  }

  function previewTemplate(id) {
    const t = templates.find(x => x.id === id);
    if (!t) return;
    const meals = t.template_data?.meals || [];
    $('gnStatus').innerHTML = `<div class="card"><h3>${esc(t.name)}</h3><p class="small">${esc(t.description || '')}</p>${meals.map(m => `<div class="meal"><b>${esc(m.name)}</b><ul>${(m.items || []).map(i => `<li>${esc(i.ingredient_name)} · ${esc(i.quantity)} ${esc(i.unit)}</li>`).join('')}</ul></div>`).join('')}<button class="primary" id="gnUseTemplate">Use this template</button></div>`;
    $('gnUseTemplate').addEventListener('click', () => openEditor(changingPlan ? currentPlan : null, changingPlan ? currentMeals : [], changingPlan ? currentItems : [], t));
  }

  async function loadSaved() {
    const u = user(), p = program();
    if (!u || !p || !$('gnSaved')) return;
    const {data:plan,error} = await db().from('nutrition_plans').select('*').eq('owner_id',u.id).eq('program_id',p.id).limit(1).maybeSingle();
    if (error) { $('gnSaved').innerHTML = '<div class="notice">Could not load nutrition plan: '+esc(error.message)+'</div>'; return; }
    if (!plan) { currentPlan = null; currentMeals=[]; currentItems=[]; editing=false; changingPlan=false; $('gnSaved').innerHTML = ''; $('gnSetup').classList.remove('hidden'); return; }
    const {data:meals,error:me} = await db().from('meals').select('*').eq('owner_id',u.id).eq('program_id',p.id).eq('nutrition_plan_id',plan.id).order('sort_order');
    if (me) throw me;
    const ids = (meals || []).map(m => m.id);
    let items = [];
    if (ids.length) {
      const {data,error:ie} = await db().from('meal_items').select('*').eq('owner_id',u.id).eq('program_id',p.id).in('meal_id',ids).order('sort_order');
      if (ie) throw ie;
      items = data || [];
    }
    currentPlan = plan; currentMeals = meals || []; currentItems = items;
    $('gnSetup').classList.add('hidden');
    renderView(p);
  }

  function totals(items) {
    return items.reduce((a,i) => {
      for (const k of ['calories','protein_g','carbs_g','fat_g','fibre_g']) a[k] += num(i[k]);
      return a;
    }, {calories:0,protein_g:0,carbs_g:0,fat_g:0,fibre_g:0});
  }
  function macroLine(t) {
    return `${fmt(t.calories)} kcal · P ${fmt(t.protein_g)}g · C ${fmt(t.carbs_g)}g · F ${fmt(t.fat_g)}g · Fibre ${fmt(t.fibre_g)}g`;
  }

  function renderView(p) {
    const host = $('gnSaved');
    const total = totals(currentItems);
    host.innerHTML = `
      <div class="dayrow"><div><h2>Nutrition plan</h2><p class="small">Programme · ${esc(p.name)}</p></div><div class="actions"><button class="secondary" id="gnEdit">Edit plan</button><button class="secondary" id="gnChange">Change plan</button></div></div>
      <h3>${esc(currentPlan.name)}</h3><p class="small">${esc(currentPlan.description || '')}</p>
      <div class="metric"><span>Daily plan totals (sum of listed meals)</span><b>${fmt(total.calories)} kcal</b><span>${macroLine(total)}</span></div>
      ${currentMeals.map(m => { const its=currentItems.filter(i=>i.meal_id===m.id); return `<section class="meal"><div class="meal-head"><b>${esc(m.name)}</b><span class="pill">${esc(m.scheduled_time || m.meal_type || '')}</span></div><ul>${its.map(i=>`<li>${esc(i.ingredient_name)} · ${esc(i.quantity)} ${esc(i.unit)} — ${fmt(i.calories)} kcal, P ${fmt(i.protein_g)}g</li>`).join('')}</ul><p class="small">${macroLine(totals(its))}</p></section>`; }).join('')}`;
    $('gnEdit').addEventListener('click', () => openEditor(currentPlan,currentMeals,currentItems));
    $('gnChange').addEventListener('click', () => {
      editing = true;
      changingPlan = true;
      $('gnSaved').innerHTML = '';
      $('gnSetup').classList.remove('hidden');
      $('gnStatus').textContent = 'Choose a new template or start blank. Your current plan stays in place until you confirm replacement.';
      $('gnBlank').textContent = 'Replace with a blank plan';
    });
  }

  function itemRow(item = {}) {
    return `<div class="meal" data-item>
      <div class="grid">
        <div class="span-6 field"><label>Ingredient</label><input data-ing-name value="${esc(item.ingredient_name || '')}" placeholder="e.g. oats"></div>
        <div class="span-3 field"><label>Quantity</label><input data-ing-qty type="number" min="0" step="any" value="${esc(item.quantity ?? '')}"></div>
        <div class="span-3 field"><label>Unit</label><input data-ing-unit value="${esc(item.unit || 'g')}"></div>
        ${[['calories','Calories'],['protein_g','Protein (g)'],['carbs_g','Carbs (g)'],['fat_g','Fat (g)'],['fibre_g','Fibre (g)']].map(([k,l])=>`<div class="span-4 field"><label>${l}</label><input data-${k} type="number" min="0" step="any" value="${esc(item[k] ?? 0)}"></div>`).join('')}
      </div><button class="danger" type="button" data-remove-item>Remove ingredient</button>
    </div>`;
  }

  function mealEditor(meal = {}) {
    return `<section class="meal" data-meal>
      <div class="grid">
        <div class="span-6 field"><label>Meal name</label><input data-meal-name value="${esc(meal.name || 'Meal')}"></div>
        <div class="span-3 field"><label>Meal type</label><input data-meal-type value="${esc(meal.meal_type || 'meal')}"></div>
        <div class="span-3 field"><label>Time</label><input data-meal-time type="time" value="${esc(meal.scheduled_time || '')}"></div>
      </div>
      <div class="dayrow"><b>Ingredients</b><button class="secondary" type="button" data-add-item>Add ingredient</button></div>
      <div data-items>${(meal.items || []).map(itemRow).join('')}</div>
      <button class="danger" type="button" data-remove-meal>Remove meal</button>
    </section>`;
  }

  function openEditor(plan, meals, items, template = null) {
    const host = $('gnSaved');
    const p = program();
    let sourceMeals = template?.template_data?.meals || (meals.length ? meals.map(m => ({...m,items:items.filter(i=>i.meal_id===m.id)})) : []);
    host.innerHTML = `
      <div class="dayrow"><div><h2>${plan ? 'Edit nutrition plan' : 'Create nutrition plan'}</h2><p class="small">Programme · ${esc(p?.name || '')}</p></div></div>
      <div class="field"><label>Plan name</label><input id="gnName" value="${esc(plan?.name || template?.name || '')}" placeholder="e.g. High-protein nutrition plan"></div>
      <div class="field"><label>Description</label><textarea id="gnDescription">${esc(plan?.description || template?.description || '')}</textarea></div>
      <div class="grid">
        ${[['daily_calorie_target','Daily calorie target'],['protein_target_g','Protein target (g)'],['carbs_target_g','Carbs target (g)'],['fat_target_g','Fat target (g)'],['fibre_target_g','Fibre target (g)']].map(([k,l])=>`<div class="span-4 field"><label>${l}</label><input id="gn-${k}" type="number" min="0" step="any" value="${esc(plan?.[k] ?? '')}"></div>`).join('')}
      </div>
      <div id="gnMeals">${sourceMeals.map(mealEditor).join('')}</div>
      <div class="actions"><button class="secondary" id="gnAddMeal">Add meal</button><button class="secondary" id="gnCancel">Cancel</button><button class="primary" id="gnSave">Save nutrition plan</button></div>
      <p class="small" id="gnEditStatus" aria-live="polite"></p>`;
    $('gnAddMeal').addEventListener('click', () => {
      $('gnMeals').insertAdjacentHTML('beforeend',mealEditor({name:'New meal',meal_type:'meal'}));
      wireMeal($('gnMeals').lastElementChild);
    });
    $('gnMeals').querySelectorAll('[data-meal]').forEach(wireMeal);
    $('gnCancel').addEventListener('click', () => plan ? loadSaved() : (editing=false, $('gnSaved').innerHTML='', $('gnSetup').classList.remove('hidden')));
    $('gnSave').addEventListener('click', () => savePlan(plan));
  }

  function wireMeal(section) {
    section.querySelector('[data-add-item]').addEventListener('click', () => {
      section.querySelector('[data-items]').insertAdjacentHTML('beforeend',itemRow());
      wireItem(section.querySelector('[data-items]').lastElementChild);
    });
    section.querySelector('[data-remove-meal]').addEventListener('click', () => section.remove());
    section.querySelectorAll('[data-item]').forEach(wireItem);
  }
  function wireItem(row) {
    row.querySelector('[data-remove-item]').addEventListener('click', () => row.remove());
  }

  async function savePlan(existingPlan) {
    const u=user(), p=program(), status=$('gnEditStatus'), button=$('gnSave');
    if (!u || !p) return;
    if (!$('gnName').value.trim()) { status.textContent='Enter a plan name.'; return; }
    const sections=[...$('gnMeals').querySelectorAll('[data-meal]')];
    const payload = {
      name:$('gnName').value.trim(), description:$('gnDescription').value.trim(),
      daily_calorie_target:num($('gn-daily_calorie_target').value)||null,
      protein_target_g:num($('gn-protein_target_g').value)||null,
      carbs_target_g:num($('gn-carbs_target_g').value)||null,
      fat_target_g:num($('gn-fat_target_g').value)||null,
      fibre_target_g:num($('gn-fibre_target_g').value)||null,
      updated_at:new Date().toISOString()
    };
    if (existingPlan && !confirm('Replace the current nutrition plan and its meals with these changes? This will remove the current meal list for this programme. Continue?')) return;
    button.disabled=true; status.textContent='Saving nutrition plan…';
    try {
      let planId=existingPlan?.id;
      if (planId) {
        const {error}=await db().from('nutrition_plans').update(payload).eq('id',planId).eq('owner_id',u.id).eq('program_id',p.id);
        if(error) throw error;
      } else {
        const {data,error}=await db().from('nutrition_plans').insert({...payload,owner_id:u.id,program_id:p.id}).select('id').single();
        if(error) throw error;
        planId=data.id;
      }
      if(existingPlan) {
        const {data:oldMeals,error:oldError}=await db().from('meals').select('id').eq('owner_id',u.id).eq('program_id',p.id).eq('nutrition_plan_id',planId);
        if(oldError) throw oldError;
        const ids=(oldMeals||[]).map(m=>m.id);
        if(ids.length) {
          const {error}=await db().from('meal_items').delete().eq('owner_id',u.id).eq('program_id',p.id).in('meal_id',ids);
          if(error) throw error;
          const {error:delMeals}=await db().from('meals').delete().eq('owner_id',u.id).eq('program_id',p.id).in('id',ids);
          if(delMeals) throw delMeals;
        }
      }
      for(let i=0;i<sections.length;i++) {
        const section=sections[i];
        const {data:meal,error:mealError}=await db().from('meals').insert({
          owner_id:u.id,program_id:p.id,nutrition_plan_id:planId,
          name:section.querySelector('[data-meal-name]').value.trim()||'Meal',
          meal_type:section.querySelector('[data-meal-type]').value.trim()||'meal',
          scheduled_time:section.querySelector('[data-meal-time]').value||null,sort_order:i+1
        }).select('id').single();
        if(mealError) throw mealError;
        const rows=[...section.querySelectorAll('[data-item]')].map((row,j)=>{
          const val=sel=>row.querySelector(sel).value;
          return {owner_id:u.id,program_id:p.id,meal_id:meal.id,
            ingredient_name:val('[data-ing-name]').trim()||'Ingredient',
            quantity:num(val('[data-ing-qty]')),unit:val('[data-ing-unit]').trim()||'serving',
            calories:num(val('[data-calories]')),protein_g:num(val('[data-protein_g]')),
            carbs_g:num(val('[data-carbs_g]')),fat_g:num(val('[data-fat_g]')),
            fibre_g:num(val('[data-fibre_g]')),sort_order:j+1};
        });
        if(rows.length) { const {error}=await db().from('meal_items').insert(rows); if(error) throw error; }
      }
      editing=false;
      await loadSaved();
    } catch(error) { status.textContent='Could not save completely: '+(error.message||'Please try again.'); button.disabled=false; }
  }

  window.addEventListener('momentum:program-ready', () => loadSaved().catch(e => { if ($('gnSaved')) $('gnSaved').innerHTML='<div class="notice">'+esc(e.message)+'</div>'; }));
  document.addEventListener('DOMContentLoaded',mount);
  const wait=setInterval(() => { if ($('appShell') && !$('appShell').classList.contains('hidden')) { mount(); clearInterval(wait); } },300);
})();