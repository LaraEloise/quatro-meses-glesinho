
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://qyvdtgtlysvhogbcifeh.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_xhri0_h6js2GkIwiSqc33g_xaayiw6d";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (id) => document.getElementById(id);
let currentUser = null;
let currentCoupleId = null;
let currentRoulette = null;
let currentCycle = 1;
let bunnyRealtime = null;
let rouletteRealtime = null;

const challenges = [
  {id:"rom-01",category:"Romântico",text:"Cada um fala três coisas pequenas que ama no outro."},
  {id:"rom-02",category:"Romântico",text:"Mandem uma mensagem como se estivessem se conhecendo hoje."},
  {id:"rom-03",category:"Romântico",text:"Escolham uma música que represente vocês e expliquem o motivo."},
  {id:"rom-04",category:"Romântico",text:"Façam uma chamada de vídeo só para ficar juntinhos por alguns minutos."},
  {id:"rom-05",category:"Romântico",text:"Relembrem o primeiro momento em que perceberam que gostavam um do outro."},
  {id:"rom-06",category:"Romântico",text:"Cada um escreve uma qualidade do outro que talvez nunca tenha dito."},
  {id:"rom-07",category:"Romântico",text:"Planejem um encontro que gostariam de viver no futuro."},
  {id:"rom-08",category:"Romântico",text:"Escolham uma foto favorita de vocês e contem por que ela é especial."},
  {id:"rom-09",category:"Romântico",text:"Façam uma lista de cinco coisas que querem viver juntos."},
  {id:"rom-10",category:"Romântico",text:"Mandem um áudio dizendo o que mais sentiram falta hoje."},
  {id:"fun-01",category:"Engraçado",text:"Desenhem um ao outro em 60 segundos, sem apagar nada."},
  {id:"fun-02",category:"Engraçado",text:"Imitem um ao outro por um minuto (com carinho KKKK)."},
  {id:"fun-03",category:"Engraçado",text:"Inventem um nome muito absurdo para um restaurante de vocês."},
  {id:"fun-04",category:"Engraçado",text:"Mandem o emoji que melhor representa o humor de hoje e defendam a escolha."},
  {id:"fun-05",category:"Engraçado",text:"Façam uma competição de quem conta a história mais sem sentido."},
  {id:"fun-06",category:"Engraçado",text:"Escolham um animal para representar cada um de vocês."},
  {id:"fun-07",category:"Engraçado",text:"Criem uma propaganda exagerada para vender uma meia imaginária."},
  {id:"fun-08",category:"Engraçado",text:"Tentem falar uma frase difícil três vezes sem rir."},
  {id:"fun-09",category:"Engraçado",text:"Inventem uma teoria conspiratória boba sobre como vocês se conheceram."},
  {id:"fun-10",category:"Engraçado",text:"Escolham um personagem que seria o melhor terceiro integrante do casal."},
  {id:"act-01",category:"Atividade juntos",text:"Assistam ao mesmo episódio ou vídeo ao mesmo tempo."},
  {id:"act-02",category:"Atividade juntos",text:"Façam uma receita simples juntos, cada um ajudando de onde estiver."},
  {id:"act-03",category:"Atividade juntos",text:"Joguem uma partida de um jogo que os dois gostem."},
  {id:"act-04",category:"Atividade juntos",text:"Montem uma playlist com três músicas cada um."},
  {id:"act-05",category:"Atividade juntos",text:"Escolham um lugar que gostariam de visitar e pesquisem juntos."},
  {id:"act-06",category:"Atividade juntos",text:"Façam um desenho colaborativo: um começa e o outro termina."},
  {id:"act-07",category:"Atividade juntos",text:"Preparem um lanche e façam uma pequena pausa para conversar."},
  {id:"act-08",category:"Atividade juntos",text:"Escolham um filme para a próxima vez em que estiverem juntos."},
  {id:"act-09",category:"Atividade juntos",text:"Cada um mostra um objeto do quarto e conta a história dele."},
  {id:"act-10",category:"Atividade juntos",text:"Façam uma chamada e contem como seria um dia perfeito lado a lado."},
  {id:"sur-01",category:"Surpresa",text:"Um de vocês escolhe uma música para o outro ouvir de olhos fechados."},
  {id:"sur-02",category:"Surpresa",text:"Preparem uma mensagem carinhosa para o outro abrir mais tarde."},
  {id:"sur-03",category:"Surpresa",text:"Escolham uma foto antiga e contem uma lembrança que ela traz."},
  {id:"sur-04",category:"Surpresa",text:"Façam uma pergunta que nunca tiveram coragem ou oportunidade de fazer."},
  {id:"sur-05",category:"Surpresa",text:"Escolham juntos uma pequena tradição para começar neste mês."},
  {id:"sur-06",category:"Surpresa",text:"Mandem uma foto de algo bonito que encontrarem hoje."},
  {id:"sur-07",category:"Surpresa",text:"Criem um apelido novo e carinhoso um para o outro."},
  {id:"sur-08",category:"Surpresa",text:"Cada um escolhe uma lembrança favorita dos últimos dias."},
  {id:"sur-09",category:"Surpresa",text:"Escrevam uma previsão engraçada sobre vocês daqui a um ano."},
  {id:"sur-10",category:"Surpresa",text:"Escolham uma data futura para fazer algo especial juntos."}
];

function message(target, text) {
  if (target) target.textContent = text || "";
}

function showOnly(panelId) {
  ["authPanel", "pairPanel", "sharedApp"].forEach(id =>
    $(id)?.classList.toggle("hidden", id !== panelId)
  );
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])
  );
}

async function loadSession() {
  const { data: { session } } = await supabase.auth.getSession();
  await handleSession(session);
}

async function handleSession(session) {
  currentUser = session?.user || null;
  currentCoupleId = null;

  if (!currentUser) {
    cleanupRealtime();
    showOnly("authPanel");
    return;
  }

  const { data, error } = await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    showOnly("pairPanel");
    message($("pairMessage"), "Não consegui verificar a dupla. Atualize a página e tente novamente.");
    return;
  }

  if (!data) {
    showOnly("pairPanel");
    return;
  }

  currentCoupleId = data.couple_id;
  showOnly("sharedApp");
  $("welcomeUser").textContent = `Nosso cantinho • ${currentUser.email || "conectados"} 💗`;

  await refreshAll();
  subscribeRealtime();
}

$("signInForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  message($("authMessage"), "Entrando...");

  const { error } = await supabase.auth.signInWithPassword({
    email: $("loginEmail").value.trim(),
    password: $("loginPassword").value
  });

  message($("authMessage"), error ? error.message : "Login realizado!");
});

$("signUpForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  message($("authMessage"), "Criando sua conta...");

  const { data, error } = await supabase.auth.signUp({
    email: $("signupEmail").value.trim(),
    password: $("signupPassword").value,
    options: {
      emailRedirectTo: `${location.origin}${location.pathname}`
    }
  });

  if (error) return message($("authMessage"), error.message);

  if (!data.session) {
    message($("authMessage"), "Conta criada! Confira seu e-mail para confirmar o cadastro e depois entre no site.");
  } else {
    message($("authMessage"), "Conta criada! Agora conecte a dupla.");
  }
});

$("createCoupleBtn")?.addEventListener("click", async () => {
  message($("pairMessage"), "Criando o cantinho de vocês...");

  const { data, error } = await supabase.rpc("create_couple");

  if (error) return message($("pairMessage"), error.message);

  const row = Array.isArray(data) ? data[0] : data;

  if (!row?.invite_code) {
    return message($("pairMessage"), "O cantinho foi criado, mas não consegui mostrar o código. Verifique a função SQL.");
  }

  $("inviteCode").textContent = row.invite_code;
  $("inviteResult").classList.remove("hidden");
  message($("pairMessage"), "Código criado! Envie-o para a outra pessoa entrar.");
  currentCoupleId = row.couple_id;
});

$("goToAppBtn")?.addEventListener("click", async () => {
  await handleSession((await supabase.auth.getSession()).data.session);
});

$("copyInviteBtn")?.addEventListener("click", async () => {
  const code = $("inviteCode").textContent;

  try {
    await navigator.clipboard.writeText(code);
    message($("pairMessage"), "Código copiado!");
  } catch {
    message($("pairMessage"), `Copie o código: ${code}`);
  }
});

$("joinCoupleForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  message($("pairMessage"), "Conectando vocês...");

  const { error } = await supabase.rpc("join_couple", {
    p_invite_code: $("inviteInput").value.trim().toUpperCase()
  });

  if (error) return message($("pairMessage"), error.message);

  await handleSession((await supabase.auth.getSession()).data.session);
});

async function signOut() {
  await supabase.auth.signOut();
}

$("signOutBtn")?.addEventListener("click", signOut);
$("signOutPairBtn")?.addEventListener("click", signOut);

supabase.auth.onAuthStateChange((_event, session) => {
  setTimeout(() => handleSession(session), 0);
});

function applyDecay(row) {
  const elapsedDays = Math.max(
    0,
    (Date.now() - new Date(row.last_updated_at).getTime()) / 86400000
  );

  return {
    hunger: Math.max(0, Math.round(row.hunger - elapsedDays * 2.5)),
    happiness: Math.max(0, Math.round(row.happiness - elapsedDays * 1.5)),
    energy: Math.max(0, Math.round(row.energy - elapsedDays * 1.5)),
    experience: row.experience || 0,
    level: row.level || 1
  };
}

function renderBunny(row) {
  const stats = applyDecay(row);

  [["hunger", "hungerBar", "hungerValue"],
   ["happiness", "happinessBar", "happinessValue"],
   ["energy", "energyBar", "energyValue"]].forEach(([key, bar, value]) => {
    $(bar).value = stats[key];
    $(value).textContent = `${stats[key]}%`;
  });

  $("petLevel").textContent = `Nível ${stats.level}`;
  $("bunnySprite").textContent = stats.energy < 20 ? "🐰💤" : "🐰";

  $("petMood").textContent =
    stats.hunger < 25 ? "Pompom está com fominha. Uma cenourinha? 🥕" :
    stats.energy < 25 ? "Pompom está cansadinho e quer descansar. 🌙" :
    stats.happiness < 25 ? "Pompom está precisando de carinho. 🤍" :
    "Pompom está feliz no jardim de vocês! ♡";
}

async function refreshBunny() {
  const { data, error } = await supabase
    .from("bunny_state")
    .select("*")
    .eq("couple_id", currentCoupleId)
    .single();

  if (error) {
    return message($("petLog"), "Não foi possível carregar Pompom. Confira se o SQL foi executado.");
  }

  renderBunny(data);

  const { data: logs } = await supabase
    .from("pet_actions")
    .select("action_type, created_at, user_email")
    .eq("couple_id", currentCoupleId)
    .order("created_at", { ascending: false })
    .limit(4);

  $("petLog").textContent = logs?.length
    ? "Cuidados recentes: " + logs.map(x =>
        `${x.user_email || "alguém"} • ${
          ({feed:"alimentou",pet:"fez carinho",play:"brincou",sleep:"colocou para dormir"})[x.action_type] || x.action_type
        }`
      ).join(" | ")
    : "Pompom ainda está esperando o primeiro carinho de vocês.";
}

async function care(action) {
  const { data, error } = await supabase.rpc("care_for_bunny", {
    p_action: action
  });

  if (error) return message($("petLog"), error.message);

  const row = Array.isArray(data) ? data[0] : data;
  if (row) renderBunny(row);

  await refreshBunny();
}

document.querySelectorAll("[data-pet-action]").forEach(btn =>
  btn.addEventListener("click", () => care(btn.dataset.petAction))
);

async function refreshRoulette() {
  const { data: state } = await supabase
    .from("roulette_state")
    .select("current_cycle")
    .eq("couple_id", currentCoupleId)
    .single();

  currentCycle = state?.current_cycle || 1;

  const { data: history } = await supabase
    .from("roulette_history")
    .select("challenge_id, category, challenge_text, status, created_at")
    .eq("couple_id", currentCoupleId)
    .eq("cycle_no", currentCycle)
    .order("created_at", { ascending: false });

  const used = new Set((history || []).map(x => x.challenge_id));
  const remaining = challenges.filter(c => !used.has(c.id));

  $("spinRouletteBtn").disabled = remaining.length === 0;
  $("spinRouletteBtn").textContent = remaining.length
    ? "Girar a roleta ♡"
    : "Ciclo concluído!";

  $("newRouletteCycleBtn").classList.toggle("hidden", remaining.length !== 0);

  const list = $("rouletteHistoryList");
  list.innerHTML = "";

  if (!history?.length) {
    list.innerHTML = "<li>Ainda não temos sorteios neste ciclo. Vamos começar?</li>";
  } else {
    history.slice(0, 8).forEach(item => {
      const li = document.createElement("li");
      li.textContent = `${item.category}: ${item.challenge_text} ${
        item.status === "completed" ? "✓ concluído" :
        item.status === "accepted" ? "♡ aceito" : ""
      }`;
      list.appendChild(li);
    });
  }
}

$("spinRouletteBtn")?.addEventListener("click", async () => {
  const { data: history } = await supabase
    .from("roulette_history")
    .select("challenge_id")
    .eq("couple_id", currentCoupleId)
    .eq("cycle_no", currentCycle);

  const used = new Set((history || []).map(x => x.challenge_id));
  const remaining = challenges.filter(c => !used.has(c.id));

  if (!remaining.length) return refreshRoulette();

  const wheel = $("rouletteWheel");
  wheel.classList.remove("spinning");
  void wheel.offsetWidth;
  wheel.classList.add("spinning");

  $("spinRouletteBtn").disabled = true;

  await new Promise(resolve => setTimeout(resolve, 1200));

  currentRoulette = remaining[Math.floor(Math.random() * remaining.length)];

  const { data, error } = await supabase
    .from("roulette_history")
    .insert({
      couple_id: currentCoupleId,
      user_id: currentUser.id,
      challenge_id: currentRoulette.id,
      category: currentRoulette.category,
      challenge_text: currentRoulette.text,
      status: "drawn",
      cycle_no: currentCycle
    })
    .select()
    .single();

  $("spinRouletteBtn").disabled = false;

  if (error) {
    message($("rouletteNote"), error.message);
    return;
  }

  $("rouletteCategory").textContent = currentRoulette.category;
  $("rouletteChallenge").textContent = currentRoulette.text;
  $("rouletteResult").classList.remove("hidden");
  $("acceptChallengeBtn").classList.remove("hidden");
  $("completeChallengeBtn").classList.add("hidden");

  currentRoulette.historyId = data.id;

  await refreshRoulette();
});

$("acceptChallengeBtn")?.addEventListener("click", async () => {
  if (!currentRoulette?.historyId) return;

  const { error } = await supabase
    .from("roulette_history")
    .update({ status: "accepted" })
    .eq("id", currentRoulette.historyId);

  if (error) return message($("rouletteNote"), error.message);

  $("acceptChallengeBtn").classList.add("hidden");
  $("completeChallengeBtn").classList.remove("hidden");

  await refreshRoulette();
});

$("completeChallengeBtn")?.addEventListener("click", async () => {
  if (!currentRoulette?.historyId) return;

  const { error } = await supabase
    .from("roulette_history")
    .update({
      status: "completed",
      completed_at: new Date().toISOString()
    })
    .eq("id", currentRoulette.historyId);

  if (error) return message($("rouletteNote"), error.message);

  $("completeChallengeBtn").classList.add("hidden");
  message($("rouletteNote"), "Mais uma lembrança para guardar! 💗");

  await refreshRoulette();
});

$("newRouletteCycleBtn")?.addEventListener("click", async () => {
  const { error } = await supabase.rpc("start_new_roulette_cycle");

  if (error) return message($("rouletteNote"), error.message);

  $("rouletteResult").classList.add("hidden");
  currentRoulette = null;

  await refreshRoulette();
});

async function refreshAll() {
  await Promise.all([refreshBunny(), refreshRoulette()]);
}

function cleanupRealtime() {
  if (bunnyRealtime) supabase.removeChannel(bunnyRealtime);
  if (rouletteRealtime) supabase.removeChannel(rouletteRealtime);
  bunnyRealtime = rouletteRealtime = null;
}

function subscribeRealtime() {
  cleanupRealtime();

  bunnyRealtime = supabase
    .channel(`bunny-${currentCoupleId}`)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "bunny_state",
      filter: `couple_id=eq.${currentCoupleId}`
    }, refreshBunny)
    .subscribe();

  rouletteRealtime = supabase
    .channel(`roulette-${currentCoupleId}`)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "roulette_history",
      filter: `couple_id=eq.${currentCoupleId}`
    }, refreshRoulette)
    .subscribe();
}

loadSession();

