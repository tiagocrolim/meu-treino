(() => {
  const STORAGE_KEY = "meu_treino_pwa_v2";

  const SAMPLE_WORKOUT = [
    { treino: "Treino A - Peito/Tríceps", exercicio: "Supino Reto com Barra", series: 4, repeticoes: "8-10", carga: 40, descanso: "90s", observacoes: "Controlar a descida", grupoMuscular: "Peito" },
    { treino: "Treino A - Peito/Tríceps", exercicio: "Supino Inclinado com Halteres", series: 3, repeticoes: "10-12", carga: 16, descanso: "60s", observacoes: "", grupoMuscular: "Peito" },
    { treino: "Treino A - Peito/Tríceps", exercicio: "Crucifixo na Máquina", series: 3, repeticoes: "12", carga: 35, descanso: "60s", observacoes: "", grupoMuscular: "Peito" },
    { treino: "Treino A - Peito/Tríceps", exercicio: "Tríceps Corda na Polia", series: 3, repeticoes: "12-15", carga: 20, descanso: "60s", observacoes: "", grupoMuscular: "Tríceps" },
    { treino: "Treino B - Costas/Bíceps", exercicio: "Puxada Frontal", series: 4, repeticoes: "10", carga: 45, descanso: "90s", observacoes: "", grupoMuscular: "Costas" },
    { treino: "Treino B - Costas/Bíceps", exercicio: "Remada Curvada", series: 3, repeticoes: "10", carga: 40, descanso: "90s", observacoes: "Coluna neutra", grupoMuscular: "Costas" },
    { treino: "Treino B - Costas/Bíceps", exercicio: "Rosca Direta com Barra", series: 3, repeticoes: "10-12", carga: 20, descanso: "60s", observacoes: "", grupoMuscular: "Bíceps" },
    { treino: "Treino C - Pernas/Ombros", exercicio: "Agachamento Livre", series: 4, repeticoes: "8-10", carga: 60, descanso: "120s", observacoes: "", grupoMuscular: "Pernas" },
    { treino: "Treino C - Pernas/Ombros", exercicio: "Leg Press 45°", series: 3, repeticoes: "12", carga: 120, descanso: "90s", observacoes: "", grupoMuscular: "Pernas" },
    { treino: "Treino C - Pernas/Ombros", exercicio: "Desenvolvimento com Halteres", series: 3, repeticoes: "10", carga: 14, descanso: "60s", observacoes: "", grupoMuscular: "Ombros" },
    { treino: "Treino C - Pernas/Ombros", exercicio: "Elevação Lateral", series: 3, repeticoes: "15", carga: 8, descanso: "45s", observacoes: "", grupoMuscular: "Ombros" },
  ];

  let state = loadState();

  // Cronômetro
  let timerSeconds = 60;
  let timerRemaining = 60;
  let timerInterval = null;

  const els = {
    subtitle: document.getElementById("header-subtitle"),
    splitTabs: document.getElementById("split-tabs"),
    progressWrapper: document.getElementById("progress-wrapper"),
    progressLabel: document.getElementById("progress-label"),
    progressPercent: document.getElementById("progress-percent"),
    progressFill: document.getElementById("progress-fill"),
    emptyState: document.getElementById("empty-state"),
    workoutView: document.getElementById("workout-view"),
    exerciseList: document.getElementById("exercise-list"),
    fileInput: document.getElementById("file-input"),
    timerBar: document.getElementById("timer-bar"),
    timerDisplay: document.getElementById("timer-display"),
    timerToggle: document.getElementById("timer-toggle"),
    timerReset: document.getElementById("timer-reset"),
    modalHistory: document.getElementById("modal-history"),
    historyList: document.getElementById("history-list"),
    modalMenu: document.getElementById("modal-menu"),
    modalAddEx: document.getElementById("modal-add-exercise"),
    formAddEx: document.getElementById("form-add-exercise"),
    toast: document.getElementById("toast"),
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            splits: parsed.splits || {},
            activeSplit: parsed.activeSplit || null,
            history: parsed.history || [],
          };
        }
      }
    } catch (e) {
      console.error("Erro ao carregar estado:", e);
    }
    return { splits: {}, activeSplit: null, history: [] };
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.add("hidden"), 2400);
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  function normalizeKey(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function pickField(row, candidates) {
    const entries = Object.entries(row);
    for (const candidate of candidates) {
      const found = entries.find(([k]) => normalizeKey(k).includes(candidate));
      if (found && found[1] !== undefined && String(found[1]).trim() !== "") {
        return String(found[1]).trim();
      }
    }
    return "";
  }

  function buildSplitsFromRows(rows) {
    const splits = {};
    for (const row of rows) {
      const name = pickField(row, ["exercicio", "exercise", "nome", "movimento"]);
      if (!name) continue;

      const splitName = pickField(row, ["treino", "divisao", "dia", "ficha", "split"]) || "Treino A";
      const setsRaw = pickField(row, ["series", "serie", "sets", "set"]) || "3";
      const repsRaw = pickField(row, ["repetic", "reps", "rep"]) || "10";
      const weightRaw = pickField(row, ["carga", "peso", "kg", "weight"]);
      const restRaw = pickField(row, ["descanso", "pausa", "rest"]);
      const notesRaw = pickField(row, ["obs", "nota", "detalhe", "notes"]);
      const muscleGroupRaw = pickField(row, ["grupo muscular", "grupomuscular", "musculo", "grupo", "muscle"]);

      const cleanWeight = weightRaw.replace(",", ".").replace(/[^\d.]/g, "");

      if (!splits[splitName]) splits[splitName] = [];
      splits[splitName].push({
        id: uid(),
        name,
        sets: setsRaw,
        reps: repsRaw,
        weight: cleanWeight,
        lastWeight: cleanWeight,
        rest: restRaw,
        notes: notesRaw,
        muscleGroup: muscleGroupRaw,
        done: false,
      });
    }
    return splits;
  }

  function parseCSV(text) {
    const cleanText = text.replace(/^\uFEFF/, "").trim();
    const lines = cleanText.split(/\r?\n/).filter((l) => l.trim() !== "");
    if (lines.length < 2) return [];

    const sep = lines[0].split(";").length > lines[0].split(",").length ? ";" : ",";

    const parseLine = (line) => {
      const result = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === sep && !inQuotes) {
          result.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      result.push(cur.trim());
      return result;
    };

    const headers = parseLine(lines[0]);
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = parseLine(lines[i]);
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? "";
      });
      rows.push(obj);
    }
    return rows;
  }

  async function handleFileUpload(file) {
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();

    try {
      let rows = [];
      if (ext === "csv" || ext === "txt") {
        const text = await file.text();
        rows = parseCSV(text);
      } else if (ext === "xlsx" || ext === "xls") {
        if (typeof XLSX === "undefined") {
          showToast("Para abrir .xlsx é preciso estar online uma vez. Tente salvar como .csv.");
          return;
        }
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "array" });
        workbook.SheetNames.forEach((sheetName) => {
          const sheet = workbook.Sheets[sheetName];
          const sheetRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
          sheetRows.forEach((r) => {
            const hasSplitCol = Object.keys(r).some((k) =>
              ["treino", "divisao", "dia", "ficha", "split"].some((c) => normalizeKey(k).includes(c))
            );
            if (!hasSplitCol && workbook.SheetNames.length > 1) {
              r.Treino = sheetName;
            }
            rows.push(r);
          });
        });
      } else {
        showToast("Formato não suportado. Use .xlsx ou .csv.");
        return;
      }

      const splits = buildSplitsFromRows(rows);
      const splitNames = Object.keys(splits);
      if (splitNames.length === 0) {
        showToast("Não encontrei exercícios. Verifique se há uma coluna 'Exercício'.");
        return;
      }

      state.splits = splits;
      state.activeSplit = splitNames[0];
      saveState();
      render();
      showToast(`Planilha importada! ${splitNames.length} treino(s) carregado(s).`);
    } catch (err) {
      console.error(err);
      showToast("Erro ao ler a planilha. Verifique o arquivo.");
    } finally {
      els.fileInput.value = "";
    }
  }

  function downloadFile(filename, content, mime = "text/csv;charset=utf-8;") {
    const blob = new Blob(["\uFEFF" + content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function escapeCSV(val) {
    const s = String(val ?? "");
    if (s.includes(";") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function downloadTemplateCSV() {
    const headers = ["Treino", "Exercício", "Séries", "Repetições", "Carga", "Descanso", "Observações", "Grupo Muscular"];
    const lines = [headers.join(";")];
    SAMPLE_WORKOUT.forEach((row) => {
      lines.push(
        [row.treino, row.exercicio, row.series, row.repeticoes, row.carga, row.descanso, row.observacoes, row.grupoMuscular]
          .map(escapeCSV)
          .join(";")
      );
    });
    downloadFile("modelo-treino.csv", lines.join("\n"));
    showToast("Planilha modelo baixada!");
  }

  function exportCurrentPlanCSV() {
    const splitNames = Object.keys(state.splits);
    if (!splitNames.length) {
      showToast("Nenhuma planilha carregada para exportar.");
      return;
    }
    const headers = ["Treino", "Exercício", "Séries", "Repetições", "Carga", "Descanso", "Observações", "Grupo Muscular"];
    const lines = [headers.join(";")];
    splitNames.forEach((splitName) => {
      state.splits[splitName].forEach((ex) => {
        lines.push(
          [splitName, ex.name, ex.sets, ex.reps, ex.weight || ex.lastWeight || "", ex.rest || "", ex.notes || "", ex.muscleGroup || ""]
            .map(escapeCSV)
            .join(";")
        );
      });
    });
    downloadFile("meu-treino-atualizado.csv", lines.join("\n"));
    showToast("Planilha atual exportada!");
  }

  function exportHistoryCSV() {
    if (!state.history.length) {
      showToast("Ainda não há treinos salvos no histórico.");
      return;
    }
    const headers = ["Data", "Treino", "Exercício", "Séries", "Repetições", "Peso (kg)", "Grupo Muscular"];
    const lines = [headers.join(";")];
    state.history.forEach((entry) => {
      entry.exercises.forEach((ex) => {
        lines.push(
          [entry.dateLabel, entry.split, ex.name, ex.sets || "", ex.reps || "", ex.weight || "0", ex.muscleGroup || ""]
            .map(escapeCSV)
            .join(";")
        );
      });
    });
    downloadFile("historico-treinos.csv", lines.join("\n"));
    showToast("Histórico exportado!");
  }

  // Renderização principal (1 linha por exercício)
  function render() {
    const splitNames = Object.keys(state.splits);
    const hasData = splitNames.length > 0;

    els.emptyState.classList.toggle("hidden", hasData);
    els.workoutView.classList.toggle("hidden", !hasData);
    els.progressWrapper.classList.toggle("hidden", !hasData);
    els.timerBar.classList.toggle("hidden", !hasData);

    if (!hasData) {
      els.subtitle.textContent = "Importe sua planilha para começar";
      els.splitTabs.innerHTML = "";
      return;
    }

    if (!state.activeSplit || !state.splits[state.activeSplit]) {
      state.activeSplit = splitNames[0];
    }

    const exercises = state.splits[state.activeSplit];
    els.subtitle.textContent = `${exercises.length} exercício(s) • salvo offline`;

    // Tabs de divisão + botão de apagar no treino ativo + botão '+' para novo treino
    els.splitTabs.innerHTML = "";
    splitNames.forEach((name) => {
      const isActive = name === state.activeSplit;
      const tab = document.createElement("div");
      tab.className = "split-tab" + (isActive ? " active" : "");
      tab.setAttribute("role", "button");
      tab.tabIndex = 0;

      const label = document.createElement("span");
      label.textContent = name;
      tab.appendChild(label);

      tab.addEventListener("click", () => {
        if (state.activeSplit !== name) {
          state.activeSplit = name;
          saveState();
          render();
        }
      });

      if (isActive) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "split-tab-del";
        delBtn.title = `Apagar ${name}`;
        delBtn.setAttribute("aria-label", `Apagar ${name}`);
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (confirm(`Apagar o treino "${name}" e todos os exercícios dele?`)) {
            delete state.splits[name];
            const remaining = Object.keys(state.splits);
            state.activeSplit = remaining[0] || null;
            saveState();
            render();
            showToast(`Treino "${name}" apagado.`);
          }
        });
        tab.appendChild(delBtn);
      }

      els.splitTabs.appendChild(tab);
    });

    const addSplitBtn = document.createElement("button");
    addSplitBtn.type = "button";
    addSplitBtn.className = "split-tab-add";
    addSplitBtn.title = "Adicionar novo treino";
    addSplitBtn.setAttribute("aria-label", "Adicionar novo treino");
    addSplitBtn.textContent = "+";
    addSplitBtn.addEventListener("click", () => {
      const nextLetter = String.fromCharCode(65 + splitNames.length);
      const suggested = `Treino ${nextLetter}`;
      const newName = prompt("Nome do novo treino:", suggested)?.trim();
      if (!newName) return;
      if (state.splits[newName]) {
        showToast("Já existe um treino com esse nome.");
        return;
      }
      state.splits[newName] = [];
      state.activeSplit = newName;
      saveState();
      render();
      showToast(`Treino "${newName}" criado!`);
    });
    els.splitTabs.appendChild(addSplitBtn);

    // Progresso
    const total = exercises.length;
    const done = exercises.filter((ex) => ex.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    els.progressLabel.textContent =
      total > 0 && done === total
        ? `${done} de ${total} exercícios • Tá pago ✓`
        : `${done} de ${total} exercícios`;
    els.progressPercent.textContent = `${pct}%`;
    els.progressFill.style.width = `${pct}%`;

    // Lista compacta: nome em cima + campos embaixo na mesma célula
    if (exercises.length === 0) {
      els.exerciseList.innerHTML = `
        <div class="empty-split-msg">
          Nenhum exercício neste treino ainda. Toque em <strong>+ Adicionar exercício</strong> abaixo.
        </div>
      `;
      return;
    }

    els.exerciseList.innerHTML = "";

    exercises.forEach((ex, exIndex) => {
      const row = document.createElement("div");
      row.className = "exercise-row" + (ex.done ? " done" : "");

      const metaParts = [];
      if (ex.rest) metaParts.push(`⏱${escapeHtml(ex.rest)}`);
      if (ex.notes) metaParts.push(escapeHtml(ex.notes));
      const muscleInline = ex.muscleGroup ? ` <span class="exercise-muscle">(${escapeHtml(ex.muscleGroup)})</span>` : "";

      const currentSets = String(ex.sets || "3");
      const setOptions = ["1", "2", "3", "4"];
      if (!setOptions.includes(currentSets)) setOptions.push(currentSets);
      const optionsHtml = setOptions
        .map((n) => `<option value="${escapeAttr(n)}" ${n === currentSets ? "selected" : ""}>${escapeHtml(n)}</option>`)
        .join("");

      row.innerHTML = `
        <button type="button" class="check-btn ${ex.done ? "checked" : ""}" aria-label="Marcar ${escapeAttr(ex.name)} como feito">
          ${ex.done ? "✓" : ""}
        </button>
        <div class="exercise-body">
          <div class="exercise-top">
            <p class="exercise-title">${escapeHtml(ex.name)}${muscleInline}</p>
            <button type="button" class="delete-row-btn" title="Deletar exercício" aria-label="Deletar ${escapeAttr(ex.name)}">✕</button>
          </div>
          <div class="exercise-controls">
            <label class="ctrl-group">
              <span class="ctrl-label">Sér.</span>
              <select class="inline-input sets-select" aria-label="Séries de ${escapeAttr(ex.name)}">
                ${optionsHtml}
              </select>
            </label>
            <label class="ctrl-group">
              <span class="ctrl-label">Reps</span>
              <input
                type="text"
                inputmode="numeric"
                class="inline-input reps-input"
                placeholder="10"
                value="${escapeAttr(ex.reps)}"
                aria-label="Repetições de ${escapeAttr(ex.name)}"
              />
            </label>
            <div class="weight-box">
              <input
                type="number"
                inputmode="decimal"
                step="0.5"
                min="0"
                class="inline-input weight-input"
                placeholder="0"
                value="${escapeAttr(ex.weight)}"
                aria-label="Peso de ${escapeAttr(ex.name)} em kg"
              />
              <span class="weight-unit">kg</span>
            </div>
            ${metaParts.length ? `<span class="exercise-meta-inline">${metaParts.join(" • ")}</span>` : ""}
          </div>
        </div>
      `;

      row.querySelector(".check-btn").addEventListener("click", () => {
        ex.done = !ex.done;
        saveState();
        render();
      });

      row.querySelector(".sets-select").addEventListener("change", (e) => {
        ex.sets = e.target.value;
        saveState();
      });

      row.querySelector(".reps-input").addEventListener("input", (e) => {
        ex.reps = e.target.value;
        saveState();
      });

      row.querySelector(".weight-input").addEventListener("input", (e) => {
        ex.weight = e.target.value;
        saveState();
      });

      row.querySelector(".delete-row-btn").addEventListener("click", () => {
        if (confirm(`Deletar "${ex.name}" deste treino?`)) {
          exercises.splice(exIndex, 1);
          saveState();
          render();
          showToast("Exercício deletado.");
        }
      });

      els.exerciseList.appendChild(row);
    });
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function finishWorkout() {
    const splitName = state.activeSplit;
    if (!splitName || !state.splits[splitName]) return;

    const exercises = state.splits[splitName];
    const completed = exercises.filter((ex) => ex.done);

    if (completed.length === 0) {
      showToast("Marque pelo menos um exercício antes de finalizar.");
      return;
    }

    const now = new Date();
    state.history.unshift({
      id: uid(),
      dateISO: now.toISOString(),
      dateLabel: now.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      split: splitName,
      exercises: completed.map((ex) => ({
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        weight: ex.weight || "0",
        muscleGroup: ex.muscleGroup || "",
      })),
    });

    exercises.forEach((ex) => {
      if (ex.done && ex.weight) ex.lastWeight = ex.weight;
      ex.done = false;
    });

    saveState();
    render();
    showToast("Tá pago ✓ Treino salvo no histórico!");
  }

  function renderHistory() {
    if (!state.history.length) {
      els.historyList.innerHTML = `<p style="color: var(--text-muted); text-align:center;">Nenhum treino finalizado ainda.</p>`;
      return;
    }

    els.historyList.innerHTML = state.history
      .map((item) => {
        const lines = item.exercises
          .map(
            (ex) =>
              `<div class="history-ex-line"><strong>${escapeHtml(ex.name)}:</strong> ${escapeHtml(ex.sets)}×${escapeHtml(ex.reps)} • ${escapeHtml(ex.weight || "0")} kg</div>`
          )
          .join("");
        return `
          <div class="history-item">
            <div class="history-item-header">
              <span class="history-item-title">${escapeHtml(item.split)}</span>
              <span class="history-item-date">${escapeHtml(item.dateLabel)}</span>
            </div>
            ${lines}
          </div>
        `;
      })
      .join("");
  }

  // Cronômetro de descanso
  function updateTimerDisplay() {
    const m = String(Math.floor(timerRemaining / 60)).padStart(2, "0");
    const s = String(timerRemaining % 60).padStart(2, "0");
    els.timerDisplay.textContent = `${m}:${s}`;
    els.timerDisplay.classList.toggle("finished", timerRemaining === 0);
    els.timerToggle.textContent = timerInterval ? "⏸️" : "▶️";
  }

  function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    updateTimerDisplay();
  }

  function startTimer(seconds) {
    if (typeof seconds === "number") {
      timerSeconds = seconds;
      timerRemaining = seconds;
    } else if (timerRemaining <= 0) {
      timerRemaining = timerSeconds;
    }
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      timerRemaining = Math.max(0, timerRemaining - 1);
      updateTimerDisplay();
      if (timerRemaining === 0) {
        stopTimer();
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        showToast("⏱ Descanso finalizado!");
      }
    }, 1000);
    updateTimerDisplay();
  }

  // Eventos
  document.getElementById("btn-import").addEventListener("click", () => els.fileInput.click());
  document.getElementById("menu-import").addEventListener("click", () => {
    els.modalMenu.classList.add("hidden");
    els.fileInput.click();
  });

  els.fileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  });

  document.getElementById("btn-load-sample").addEventListener("click", () => {
    state.splits = buildSplitsFromRows(SAMPLE_WORKOUT);
    state.activeSplit = Object.keys(state.splits)[0];
    saveState();
    render();
    showToast("Treino exemplo carregado!");
  });

  document.getElementById("btn-download-template").addEventListener("click", downloadTemplateCSV);
  document.getElementById("menu-download-template").addEventListener("click", () => {
    els.modalMenu.classList.add("hidden");
    downloadTemplateCSV();
  });

  document.getElementById("menu-export-plan").addEventListener("click", () => {
    els.modalMenu.classList.add("hidden");
    exportCurrentPlanCSV();
  });

  document.getElementById("menu-uncheck-all").addEventListener("click", () => {
    if (state.activeSplit && state.splits[state.activeSplit]) {
      state.splits[state.activeSplit].forEach((ex) => (ex.done = false));
      saveState();
      render();
      showToast("Exercícios desmarcados.");
    }
    els.modalMenu.classList.add("hidden");
  });

  document.getElementById("menu-reset-all").addEventListener("click", () => {
    if (confirm("Tem certeza que deseja apagar toda a planilha e o histórico?")) {
      state = { splits: {}, activeSplit: null, history: [] };
      saveState();
      render();
      els.modalMenu.classList.add("hidden");
      showToast("Dados apagados.");
    }
  });

  document.getElementById("btn-history").addEventListener("click", () => {
    renderHistory();
    els.modalHistory.classList.remove("hidden");
  });

  document.getElementById("btn-export-history").addEventListener("click", exportHistoryCSV);

  document.getElementById("btn-menu").addEventListener("click", () => {
    els.modalMenu.classList.remove("hidden");
  });

  document.getElementById("btn-add-exercise").addEventListener("click", () => {
    els.formAddEx.reset();
    document.getElementById("new-ex-sets").value = "3";
    document.getElementById("new-ex-reps").value = "10";
    els.modalAddEx.classList.remove("hidden");
  });

  els.formAddEx.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.activeSplit) return;

    const name = document.getElementById("new-ex-name").value.trim();
    const sets = document.getElementById("new-ex-sets").value.trim() || "3";
    const reps = document.getElementById("new-ex-reps").value.trim() || "10";
    const weight = document.getElementById("new-ex-weight").value.trim();
    const notes = document.getElementById("new-ex-notes").value.trim();
    const muscleGroup = document.getElementById("new-ex-muscle").value.trim();

    if (!name) return;

    state.splits[state.activeSplit].push({
      id: uid(),
      name,
      sets,
      reps,
      weight,
      lastWeight: weight,
      rest: "",
      notes,
      muscleGroup,
      done: false,
    });

    saveState();
    render();
    els.modalAddEx.classList.add("hidden");
    showToast("Exercício adicionado!");
  });

  document.getElementById("btn-finish-workout").addEventListener("click", finishWorkout);

  document.querySelectorAll(".close-modal").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close)?.classList.add("hidden");
    });
  });

  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  });

  document.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const secs = parseInt(btn.dataset.seconds, 10);
      startTimer(secs);
    });
  });

  els.timerToggle.addEventListener("click", () => {
    if (timerInterval) stopTimer();
    else startTimer();
  });

  els.timerReset.addEventListener("click", () => {
    stopTimer();
    timerRemaining = timerSeconds;
    updateTimerDisplay();
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  updateTimerDisplay();
  render();
})();
