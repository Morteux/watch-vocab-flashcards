(() => {
  "use strict";

  const STORAGE_KEY = "watch-vocab-flashcards-progress-v1";
  const words = Array.isArray(window.FLASHCARDS) ? window.FLASHCARDS : [];
  const $ = (id) => document.getElementById(id);

  const els = {
    search: $("search"), category: $("category"), progressText: $("progress-text"),
    progressBar: $("progress-bar"), categoryLabel: $("category-label"),
    cardCount: $("card-count"), flashcard: $("flashcard"), faceLabel: $("face-label"),
    term: $("term"), hint: $("hint"), reveal: $("reveal"), remember: $("remember"),
    previous: $("previous"), next: $("next"), shuffle: $("shuffle"), reset: $("reset"),
    direction: $("direction"), deckSummary: $("deck-summary"), intro: document.querySelector(".intro"),
  };

  let learned = loadLearned();
  let deck = [...words];
  let index = 0;
  let isFlipped = false;
  let japaneseToEnglish = true;

  function loadLearned() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return new Set(Array.isArray(saved) ? saved : []);
    } catch (_error) {
      return new Set();
    }
  }

  function saveLearned() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...learned])); }
    catch (_error) { /* Storage may be disabled; cards still work for this session. */ }
  }

  function addCategories() {
    const categories = [...new Set(words.map((word) => word.category))];
    categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      els.category.appendChild(option);
    });
  }

  function updateProgress() {
    const count = learned.size;
    const percent = words.length ? (count / words.length) * 100 : 0;
    els.progressText.textContent = `${count} / ${words.length}`;
    els.progressBar.style.width = `${percent}%`;
    els.deckSummary.textContent = `全${words.length}語を収録`;
  }

  function currentWord() { return deck[index] || null; }

  function render() {
    const word = currentWord();
    updateProgress();

    if (!word) {
      els.categoryLabel.textContent = "該当する単語がありません";
      els.cardCount.textContent = "000 / 000";
      els.flashcard.hidden = true;
      els.reveal.disabled = true;
      els.remember.disabled = true;
      els.previous.disabled = true;
      els.next.disabled = true;
      els.deckSummary.textContent = "検索条件を変更してください";
      return;
    }

    els.flashcard.hidden = false;
    els.reveal.disabled = false;
    els.categoryLabel.textContent = word.category;
    els.cardCount.textContent = `${String(index + 1).padStart(3, "0")} / ${String(deck.length).padStart(3, "0")}`;

    const front = japaneseToEnglish ? word.ja : word.en;
    const back = japaneseToEnglish ? word.en : word.ja;
    els.faceLabel.textContent = isFlipped ? (japaneseToEnglish ? "英語" : "日本語") : (japaneseToEnglish ? "日本語" : "英語");
    els.term.textContent = isFlipped ? back : front;
    els.term.lang = isFlipped ? (japaneseToEnglish ? "en" : "ja") : (japaneseToEnglish ? "ja" : "en");
    els.term.classList.toggle("is-english", els.term.lang === "en");
    els.hint.textContent = isFlipped ? `No. ${word.id} ・ タップして問題に戻る` : "タップして答えを表示";
    els.flashcard.classList.toggle("is-answer", isFlipped);
    els.flashcard.setAttribute("aria-label", isFlipped ? "問題に戻る" : "答えを表示する");
    els.reveal.textContent = isFlipped ? "問題に戻る" : "答えを見る";

    const isKnown = learned.has(word.id);
    els.remember.disabled = !isFlipped;
    els.remember.classList.toggle("is-known", isKnown);
    els.remember.textContent = isKnown ? "覚えた ✓" : "覚えた";
    els.previous.disabled = index <= 0;
    els.next.disabled = index >= deck.length - 1;
    els.deckSummary.textContent = `表示中：${deck.length}語 ・ 覚えた：${learned.size}語`;
  }

  function flip() { if (currentWord()) { isFlipped = !isFlipped; render(); } }

  function move(step) {
    if (!deck.length) return;
    const nextIndex = Math.max(0, Math.min(deck.length - 1, index + step));
    if (nextIndex !== index) {
      index = nextIndex;
      isFlipped = false;
      render();
    }
  }

  function applyFilters() {
    const query = els.search.value.trim().toLocaleLowerCase();
    const category = els.category.value;
    deck = words.filter((word) => {
      const matchesCategory = !category || word.category === category;
      const matchesQuery = !query || `${word.en} ${word.ja} ${word.id}`.toLocaleLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
    index = 0;
    isFlipped = false;
    render();
  }

  function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    index = 0;
    isFlipped = false;
    render();
  }

  function resetProgress() {
    const confirmed = window.confirm("学習状況をリセットして、最初のカードに戻りますか？");
    if (!confirmed) return;
    learned.clear();
    saveLearned();
    els.search.value = "";
    els.category.value = "";
    deck = [...words];
    index = 0;
    isFlipped = false;
    render();
  }

  els.flashcard.addEventListener("click", flip);
  els.reveal.addEventListener("click", flip);
  els.remember.addEventListener("click", () => {
    const word = currentWord();
    if (!word || !isFlipped) return;
    if (learned.has(word.id)) learned.delete(word.id);
    else learned.add(word.id);
    saveLearned();
    render();
  });
  els.previous.addEventListener("click", () => move(-1));
  els.next.addEventListener("click", () => move(1));
  els.search.addEventListener("input", applyFilters);
  els.category.addEventListener("change", applyFilters);
  els.shuffle.addEventListener("click", shuffleDeck);
  els.reset.addEventListener("click", resetProgress);
  els.direction.addEventListener("click", () => {
    japaneseToEnglish = !japaneseToEnglish;
    isFlipped = false;
    els.direction.textContent = japaneseToEnglish ? "出題方向：日 → 英" : "出題方向：英 → 日";
    els.intro.textContent = japaneseToEnglish ? "日本語を見て、英語の名称を思い出そう。" : "英語を見て、日本語の名称を確認しよう。";
    render();
  });

  document.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
    if (event.code === "Space" || event.code === "Enter") {
      if (event.target === document.body) { event.preventDefault(); flip(); }
    } else if (event.key === "ArrowRight") move(1);
    else if (event.key === "ArrowLeft") move(-1);
  });

  addCategories();
  render();
})();
