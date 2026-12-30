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
    host.innerHTML = '<div id="gnSaved"></div><div id="gnSetup"><div class="dayrow"><div><h2>Your nutrition targets</h2><p class="small">Estimate your energy needs and choose a goal before building meals.</p></div></div><div id="gnCalculator"></div><div class="dayrow" style="margin-top:20px"><h2>Build your meal plan</h2></div><div id="gnTemplates"></div><div class="actions"><button class="secondary" id="gnBlank">Create a custom plan</button></div><p class="small" id="gnStatus" aria-live="polite"></p></div>';
    $('gnBlank').addEventListener('click', () => openEditor(editing ? currentPlan : null, editing ? currentMeals : [], editing ? currentItems : []));
    loadProfileAndCalculate();
    loadTemplates();
    loadSaved();
  }


  let nutritionProfile = null;
  let calculatedTargets = null;

  function calculateTargets(data, goal) {
    const birth = data.birth_date ? new Date(data.birth_date + 'T00:00:00') : null;
    const age = birth && !Number.isNaN(birth.getTime()) ? Math.floor((Date.now() - birth.getTime()) / 31557600000) : Number(data.age);
    const weight = Number(data.weight_kg), height = Number(data.height_cm);
    const sex = String(data.sex || '').trim().toLowerCase();
    const activityKey = String(data.activity_level || '').trim().toLowerCase().replaceAll(' ','_');
    const activity = {sedentary:1.2,lightly_active:1.375,moderately_active:1.55,very_active:1.725,extremely_active:1.9}[activityKey];
    const missing = [];
    if (!Number.isFinite(age) || age < 18 || age > 100) missing.push('age (18–100)');
    if (!['male','female'].includes(sex)) missing.push('sex (male or female)');
    if (!height || height < 120 || height > 230) missing.push('height (120–230 cm)');
    if (!weight || weight < 30 || weight > 300) missing.push('weight (30–300 kg)');
    if (!activity) missing.push('activity level');
    if (missing.length) return {error:'Please check: '+missing.join(', ')+'.'};
    const bmr = 10*weight + 6.25*height - 5*age + (sex === 'male' ? 5 : -161);
    const tdee = bmr * activity;
    const adjustments = {fat_loss:-400,maintenance:0,recomposition:-100,lean_bulk:200};
    const calories = Math.round((tdee + adjustments[goal])/50)*50;
    const proteinFactor = 1.8;
    const protein = Math.round(weight*proteinFactor);
    const fat = Math.round(weight*0.8);
    const carbs = Math.max(0,Math.round((calories-protein*4-fat*9)/4));
    return {age,bmr:Math.round(bmr),tdee:Math.round(tdee),calories,protein,fat,carbs,fibre:Math.round(calories/1000*14),goal};
  }

  async function loadProfileAndCalculate() {
    const u=user(), p=program();
    if (!u || !p) return;
    const [{data:profile,error:pe},{data:prefs,error:pre}] = await Promise.all([
      db().from('profiles').select('birth_date,sex,height_cm').eq('id',u.id).single(),
      db().from('user_preferences').select('activity_level,preferences_extra').eq('owner_id',u.id).maybeSingle()
    ]);
    if (pe || pre) { $('gnCalculator').innerHTML='<div class="notice">Could not load your saved profile details. Please try refreshing.</div>'; return; }
    const onboarding = prefs?.preferences_extra?.onboarding_draft || {};
    const mergedProfile = {
      birth_date:profile?.birth_date || onboarding.birth_date || null,
      sex:profile?.sex || onboarding.sex || null,
      height_cm:profile?.height_cm || (onboarding.height_cm ? Number(onboarding.height_cm) : null),
      activity_level:prefs?.activity_level || onboarding.activity_level || null
    };
    let weight = Number(p.starting_weight_kg || 0);
    const {data:latest,error:we} = await db().from('measurements').select('value,measured_on').eq('owner_id',u.id).eq('program_id',p.id).eq('metric','weight').order('measured_on',{ascending:false}).limit(1).maybeSingle();
    if (!we && latest?.value) weight=Number(latest.value);
    nutritionProfile={...mergedProfile,weight_kg:weight};
    renderCalculator();
  }

  function renderCalculator() {
    const host=$('gnCalculator');
    const defaultGoal = String(program()?.primary_goal || '').toLowerCase().includes('muscle') ? 'lean_bulk' : 'fat_loss';
    host.innerHTML=`
      <div class="grid">
        <div class="span-4 field"><label>Current weight (kg)</label><input id="gnCalcWeight" type="number" min="30" max="300" step=".1" value="${esc(nutritionProfile.weight_kg || '')}" placeholder="Enter weight"></div>
        <div class="span-4 field"><label>Activity level</label><select id="gnCalcActivity">${[['sedentary','Sedentary'],['lightly_active','Lightly active'],['moderately_active','Moderately active'],['very_active','Very active'],['extremely_active','Extremely active']].map(([v,l])=>`<option value="${v}" ${nutritionProfile.activity_level===v?'selected':''}>${l}</option>`).join('')}</select></div>
        <div class="span-4 field"><label>Your goal</label><select id="gnCalcGoal">${[['fat_loss','Fat loss'],['maintenance','Maintain weight'],['recomposition','Body recomposition'],['lean_bulk','Lean muscle gain']].map(([v,l])=>`<option value="${v}" ${defaultGoal===v?'selected':''}>${l}</option>`).join('')}</select></div>
      </div>
      <p class="small">Age, sex and height come from your profile. Activity and current weight can be adjusted here.</p>
      <div class="actions"><button class="primary" id="gnCalculate">Calculate my targets</button></div>
      <div id="gnCalcResult"></div>`;
    $('gnCalculate').addEventListener('click', () => {
      nutritionProfile.weight_kg=Number($('gnCalcWeight').value);
      nutritionProfile.activity_level=$('gnCalcActivity').value;
      calculatedTargets=calculateTargets(nutritionProfile,$('gnCalcGoal').value);
      const out=$('gnCalcResult');
      if(calculatedTargets?.error) { out.innerHTML='<div class="notice">'+esc(calculatedTargets.error)+'</div>'; return; }
      const t=calculatedTargets;
      out.innerHTML=`
        <div class="grid" style="margin-top:14px">
          <div class="span-4 metric"><span>Estimated maintenance</span><b>${t.tdee.toLocaleString()} kcal</b><span>TDEE estimate</span></div>
          <div class="span-4 metric"><span>Suggested daily intake</span><b>${t.calories.toLocaleString()} kcal</b><span>${$('gnCalcGoal').selectedOptions[0].textContent}</span></div>
          <div class="span-4 metric"><span>Estimated BMR</span><b>${t.bmr.toLocaleString()} kcal</b><span>Resting energy estimate</span></div>
        </div>
        <div class="meal"><b>Suggested daily macros</b><p class="small">Protein ${t.protein}g · Carbs ${t.carbs}g · Fat ${t.fat}g · Fibre ${t.fibre}g</p><button class="primary" id="gnUseTargets">Use these targets in my meal plan</button></div>
        <p class="small">These are estimates, not medical advice. Actual energy needs vary; review progress over 2–3 weeks and adjust gradually. If pregnant, breastfeeding, under 18, or managing a medical condition, seek individual guidance rather than using these default targets.</p>`;
      $('gnUseTargets').addEventListener('click', () => openEditor(null,[],[],null,t));
    });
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
    const displayed = {
      calories:currentPlan.daily_calorie_target,
      protein_g:currentPlan.protein_target_g,
      carbs_g:currentPlan.carbs_target_g,
      fat_g:currentPlan.fat_target_g,
      fibre_g:currentPlan.fibre_target_g
    };
    host.innerHTML = `
      <div class="dayrow"><div><h2>Nutrition plan</h2><p class="small">Programme · ${esc(p.name)}</p></div><div class="actions"><button class="secondary" id="gnAddOptions">Add meal options</button><button class="secondary" id="gnEdit">Edit plan</button><button class="secondary" id="gnChange">Change plan</button></div></div>
      <h3>${esc(currentPlan.name)}</h3><p class="small">${esc(currentPlan.description || '')}</p>
      <div class="metric"><span>Your daily nutrition targets</span><b>${displayed.calories ? fmt(displayed.calories)+' kcal' : 'Targets not set'}</b><span>${macroLine(displayed)}</span></div>
      ${currentMeals.length ? currentMeals.map(m => `<section class="meal"><div class="meal-head"><b>${esc(m.name)}</b><span class="pill">${esc(m.scheduled_time || m.meal_type || '')}</span></div><p>${esc(m.notes || 'No meal description added.')}</p></section>`).join('') : '<p class="small">No meals added yet. Add meals whenever you are ready.</p>'}`;
    $('gnAddOptions').addEventListener('click', () => openAddMeals());
    $('gnEdit').addEventListener('click', () => openEditor(currentPlan,currentMeals,currentItems));
    $('gnChange').addEventListener('click', () => {
      editing = true;
      changingPlan = true;
      $('gnSaved').innerHTML = '';
      $('gnSetup').classList.remove('hidden');
      $('gnStatus').textContent = 'Choose a new template or start blank. Your current plan stays in place until you confirm replacement.';
      $('gnBlank').textContent = 'Replace with a blank plan';
      $('gnBlank').insertAdjacentHTML('afterend', '<button class="secondary" type="button" id="gnCancelChange">Cancel</button>');
      $('gnCancelChange').addEventListener('click', () => {
        changingPlan = false;
        editing = false;
        $('gnBlank').textContent = 'Create a custom plan';
        loadSaved();
      });
    });
  }

  function mealEditor(meal = {}) {
    return `<section class="meal" data-meal>
      <div class="grid">
        <div class="span-6 field"><label>Meal name</label><input data-meal-name value="${esc(meal.name || 'Meal')}"></div>
        <div class="span-3 field"><label>Meal type</label><input data-meal-type value="${esc(meal.meal_type || 'meal')}"></div>
        <div class="span-3 field"><label>Time</label><input data-meal-time type="time" value="${esc(meal.scheduled_time || '')}"></div>
      </div>
      <div class="field"><label>What will you eat?</label><textarea data-meal-description rows="2" placeholder="e.g. Oats pancakes with eggs and berries">${esc(meal.notes || meal.description || '')}</textarea></div>
      <button class="danger" type="button" data-remove-meal>Remove meal</button>
    </section>`;
  }

  function openEditor(plan, meals, items, template = null, targets = null) {
    const host = $('gnSaved');
    const p = program();
    let sourceMeals = template?.template_data?.meals || (meals.length ? meals.map(m => ({...m,items:items.filter(i=>i.meal_id===m.id)})) : []);
    host.innerHTML = `
      <div class="dayrow"><div><h2>${plan ? 'Edit nutrition plan' : 'Create nutrition plan'}</h2><p class="small">Programme · ${esc(p?.name || '')}</p></div></div>
      <div class="field"><label>Plan name</label><input id="gnName" value="${esc(plan?.name || template?.name || '')}" placeholder="e.g. High-protein nutrition plan"></div>
      <div class="field"><label>Description</label><textarea id="gnDescription">${esc(plan?.description || template?.description || '')}</textarea></div>

      <div class="card" style="margin:16px 0">
        <h3>Daily targets</h3>
        <div class="grid">
          ${[['daily_calorie_target','Calories'],['protein_target_g','Protein (g)'],['carbs_target_g','Carbs (g)'],['fat_target_g','Fat (g)'],['fibre_target_g','Fibre (g)']].map(([k,l])=>`<div class="span-4 field"><label>${l}</label><input id="gn-${k}" type="number" min="0" step="any" value="${esc(plan?.[k] ?? (targets ? ({daily_calorie_target:targets.calories,protein_target_g:targets.protein,carbs_target_g:targets.carbs,fat_target_g:targets.fat,fibre_target_g:targets.fibre}[k]) : ''))}"></div>`).join('')}
        </div>
        <p class="small">Suggested values are calculated from your profile and current weight. You can adjust them for this programme.</p>
      </div>
      <div id="gnMeals">${sourceMeals.map(mealEditor).join('')}</div>
      <div class="actions"><button class="secondary" id="gnAddMeal">Add meal</button><button class="secondary" id="gnCancel">Cancel</button><button class="primary" id="gnSave">Save nutrition plan</button></div>
      <p class="small" id="gnEditStatus" aria-live="polite"></p>`;
    $('gnAddMeal').addEventListener('click', () => {
      if ($('gnMealPicker')) { $('gnMealPicker').remove(); return; }
      $('gnAddMeal').insertAdjacentHTML('afterend', `<div id="gnMealPicker" class="field" style="min-width:230px"><label for="gnMealChoice">Choose a meal</label><select id="gnMealChoice"><option value="">Select meal type</option><option value="Breakfast|08:00">Breakfast</option><option value="Morning snack|11:00">Morning snack</option><option value="Lunch|13:00">Lunch</option><option value="Pre-workout|16:00">Pre-workout</option><option value="Post-workout|18:00">Post-workout</option><option value="Dinner|19:30">Dinner</option><option value="Evening snack|21:00">Evening snack</option><option value="Custom meal|">Custom meal</option></select><button class="primary" type="button" id="gnAddChosenMeal">Add selected meal</button></div>`);
      $('gnAddChosenMeal').addEventListener('click', () => {
        const value=$('gnMealChoice').value;
        if(!value) return;
        const [name,time]=value.split('|');
        $('gnMeals').insertAdjacentHTML('beforeend',mealEditor({name,meal_type:name.toLowerCase().replaceAll(' ','_'),scheduled_time:time}));
        wireMeal($('gnMeals').lastElementChild);
        $('gnMealPicker').remove();
      });
    });
    $('gnMeals').querySelectorAll('[data-meal]').forEach(wireMeal);
    $('gnCancel').addEventListener('click', () => plan ? loadSaved() : (editing=false, $('gnSaved').innerHTML='', $('gnSetup').classList.remove('hidden')));
    $('gnSave').addEventListener('click', () => savePlan(plan));
  }

  function openAddMeals() {
    const host=$('gnSaved');
    host.innerHTML = `
      <div class="dayrow"><div><h2>Add meal options</h2><p class="small">Add meals to the existing plan without replacing current options or changing their IDs.</p></div></div>
      <div id="gnMeals">
        ${mealEditor({name:'Chicken curry, rice & beans palya',meal_type:'lunch',scheduled_time:'13:00',notes:'200g raw chicken breast, cooked as curry; 1 cup cooked rice; 250ml beans palya.'})}
        ${mealEditor({name:'Chicken curry, rice & beans palya',meal_type:'dinner',scheduled_time:'20:00',notes:'200g raw chicken breast, cooked as curry; 1 cup cooked rice; 250ml beans palya.'})}
      </div>
      <div class="actions"><button class="secondary" id="gnAddAnother">Add another meal</button><button class="secondary" id="gnCancelAdd">Cancel</button><button class="primary" id="gnSaveAdd">Save new options</button></div>
      <p class="small" id="gnAddStatus" aria-live="polite"></p>`;
    $('gnMeals').querySelectorAll('[data-meal]').forEach(wireMeal);
    $('gnAddAnother').addEventListener('click', () => {
      $('gnMeals').insertAdjacentHTML('beforeend',mealEditor({name:'Meal',meal_type:'lunch'}));
      wireMeal($('gnMeals').lastElementChild);
    });
    $('gnCancelAdd').addEventListener('click', () => loadSaved());
    $('gnSaveAdd').addEventListener('click', async () => {
      const status=$('gnAddStatus'), button=$('gnSaveAdd'), u=user(), p=program();
      const sections=[...$('gnMeals').querySelectorAll('[data-meal]')];
      if(!u || !p || !currentPlan) return;
      if(!sections.length) { status.textContent='Add at least one meal option.'; return; }
      button.disabled=true; status.textContent='Adding meal options…';
      try {
        let nextSort=Math.max(0,...currentMeals.map(m=>Number(m.sort_order)||0));
        for(const section of sections) {
          const mealType=section.querySelector('[data-meal-type]').value.trim().toLowerCase()||'meal';
          const {error}=await db().from('meals').insert({
            owner_id:u.id,program_id:p.id,nutrition_plan_id:currentPlan.id,
            name:section.querySelector('[data-meal-name]').value.trim()||'Meal',
            meal_type:mealType,
            scheduled_time:section.querySelector('[data-meal-time]').value||null,
            notes:section.querySelector('[data-meal-description]').value.trim(),
            sort_order:++nextSort
          });
          if(error) throw error;
        }
        await loadSaved();
      } catch(error) {
        status.textContent='Could not add all meal options: '+(error.message||'Please try again.');
        button.disabled=false;
      }
    });
  }

  function wireMeal(section) {
    const removeButton = section.querySelector('[data-remove-meal]');
    if (removeButton) removeButton.addEventListener('click', () => section.remove());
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
          scheduled_time:section.querySelector('[data-meal-time]').value||null,
          notes:section.querySelector('[data-meal-description]').value.trim(),
          sort_order:i+1
        }).select('id').single();
        if(mealError) throw mealError;
      }
      editing=false;
      await loadSaved();
    } catch(error) { status.textContent='Could not save completely: '+(error.message||'Please try again.'); button.disabled=false; }
  }

  window.addEventListener('momentum:profile-updated', () => loadProfileAndCalculate());
  window.addEventListener('momentum:program-ready', () => { loadProfileAndCalculate(); loadSaved().catch(e => { if ($('gnSaved')) $('gnSaved').innerHTML='<div class="notice">'+esc(e.message)+'</div>'; }); });
  document.addEventListener('DOMContentLoaded',mount);
  const wait=setInterval(() => { if ($('appShell') && !$('appShell').classList.contains('hidden')) { mount(); clearInterval(wait); } },300);
})();