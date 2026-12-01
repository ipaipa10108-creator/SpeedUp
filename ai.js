(function() {
  'use strict';

  const STORAGE_SETTINGS_KEY = 'speedup-ai-settings';
  const STORAGE_PROMPTS_KEY = 'speedup-ai-prompts';
  const STORAGE_MODELS_KEY = 'speedup-ai-models-cache';

  const PROVIDERS = {
    gemini: {
      name: 'Gemini',
      supportsFreeFilter: true,
      defaultModel: 'gemini-3.5-flash-lite',
      freeModels: [
        { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Free)' },
        { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Free)' },
        { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Free)' }
      ],
      allModels: [
        { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' },
        { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
        { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
        { id: 'gemini-3.5-pro', label: 'Gemini 3.5 Pro' }
      ]
    },
    openai: {
      name: 'OpenAI',
      supportsFreeFilter: false,
      defaultModel: 'gpt-4o-mini',
      allModels: [
        { id: 'gpt-4o-mini', label: 'GPT-4o mini' },
        { id: 'gpt-4o', label: 'GPT-4o' },
        { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
        { id: 'gpt-4.1', label: 'GPT-4.1' }
      ]
    },
    claude: {
      name: 'Claude',
      supportsFreeFilter: false,
      defaultModel: 'claude-sonnet-4-20250514',
      allModels: [
        { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
        { id: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
        { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' }
      ]
    },
    openrouter: {
      name: 'OpenRouter',
      supportsFreeFilter: true,
      defaultModel: '',
      freeModels: [],
      allModels: [
        { id: 'google/gemini-3.5-flash', label: '🎙️ Google: Gemini 3.5 Flash' },
        { id: 'openai/gpt-4o-mini', label: 'OpenAI: GPT-4o mini' },
        { id: 'anthropic/claude-sonnet-4', label: 'Anthropic: Claude Sonnet 4' }
      ]
    }
  };

  const DEFAULT_PROMPTS = [
    {
      id: 'default',
      name: '預設語音助手',
      content: '你是一位專業且親切的繁體中文語音分析助手。請根據提供的音檔或逐字稿內容，精準、條理清晰地回答使用者需求。'
    },
    {
      id: 'call-notes',
      name: '通話重點助手',
      content: '你是一位通話紀錄整理專家。請用繁體中文條列出通話重點：1. 對方來意與核心事項 2. 提到的日期、時間、金額或地點 3. 待辦事項與後續回覆建議。'
    },
    {
      id: 'meeting',
      name: '會議紀要助手',
      content: '你是一位專業會議秘書。請用繁體中文將音檔整理為結構化會議紀要，包含：會議主題、關鍵結論、待辦事項（負責人與時程）。'
    },
    {
      id: 'study',
      name: '學習筆記助手',
      content: '你是一位善於歸納的學習助教。請用繁體中文提煉音檔中的核心概念、重點定義與複習要點，以淺顯易懂的條列方式呈現。'
    }
  ];

  const $ = (sel) => document.querySelector(sel);

  const els = {
    settingsBtn: $('#settings-btn'),
    settingsModal: $('#settings-modal'),
    closeSettings: $('#close-settings'),
    providerTabs: $('#ai-provider-tabs'),
    apiKeyInput: $('#ai-api-key-input'),
    keyToggle: $('#ai-key-toggle'),
    freeOnlyRow: $('#ai-free-only-row'),
    freeOnlyCheckbox: $('#ai-free-only-checkbox'),
    modelSelect: $('#ai-model-select'),
    refreshModelsBtn: $('#ai-refresh-models-btn'),
    promptPresetSelect: $('#prompt-preset-select'),
    promptNewBtn: $('#prompt-new-btn'),
    promptNameInput: $('#prompt-name-input'),
    promptContentInput: $('#prompt-content-input'),
    promptSaveBtn: $('#prompt-save-btn'),
    promptDeleteBtn: $('#prompt-delete-btn'),
    aiChatCount: $('#ai-chat-count'),
    aiExportChatsBtn: $('#ai-export-chats-btn'),
    aiImportChatsInput: $('#ai-import-chats-input'),
    aiDeleteChatsBtn: $('#ai-delete-chats-btn'),
    settingsSaveBtn: $('#settings-save-btn'),
    aiSection: $('#ai-section'),
    aiActiveBadge: $('#ai-active-badge'),
    aiCopyAllBtn: $('#ai-copy-all-btn'),
    aiClearChatBtn: $('#ai-clear-chat-btn'),
    aiPromptSelect: $('#ai-prompt-select'),
    aiTranscriptBtn: $('#ai-transcript-btn'),
    aiSummaryBtn: $('#ai-summary-btn'),
    aiChatFocusBtn: $('#ai-chat-focus-btn'),
    aiStatus: $('#ai-status'),
    aiMessages: $('#ai-messages'),
    aiChatForm: $('#ai-chat-form'),
    aiChatInput: $('#ai-chat-input'),
    aiSendBtn: $('#ai-send-btn')
  };

  const STORAGE_CHATS_KEY = 'speedup-ai-chats';

  let settings = loadSettings();
  let prompts = loadPrompts();
  let editingProvider = settings.activeProvider || 'gemini';
  let editingPromptId = settings.activePromptId || prompts[0].id;
  let cachedModels = loadCachedModels();
  let currentFileName = '';
  let currentTranscript = '';
  let chatHistory = [];
  let isBusy = false;

  function loadAllChats() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_CHATS_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch (e) {
      return {};
    }
  }

  function saveAllChats(all) {
    try {
      localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(all));
    } catch (e) {
      console.warn('Failed to persist AI chats:', e);
    }
    if (typeof window.renderHistory === 'function') {
      window.renderHistory();
    }
    updateChatCountLabel();
  }

  function saveCurrentChat() {
    if (!currentFileName) return;
    const all = loadAllChats();
    if (chatHistory.length === 0 && !currentTranscript) {
      delete all[currentFileName];
    } else {
      all[currentFileName] = {
        transcript: currentTranscript || '',
        messages: chatHistory.slice(),
        updatedAt: Date.now()
      };
    }
    saveAllChats(all);
  }

  function loadChatForFile(fileName) {
    currentFileName = fileName || '';
    const all = loadAllChats();
    const entry = currentFileName ? all[currentFileName] : null;
    if (entry && Array.isArray(entry.messages)) {
      currentTranscript = entry.transcript || '';
      chatHistory = entry.messages.slice();
    } else {
      currentTranscript = '';
      chatHistory = [];
    }
    renderMessages();
  }

  function deleteChatForFile(fileName) {
    if (!fileName) return;
    const all = loadAllChats();
    if (all[fileName]) {
      delete all[fileName];
      saveAllChats(all);
    }
    if (fileName === currentFileName) {
      currentTranscript = '';
      chatHistory = [];
      renderMessages();
      syncAiSectionVisibility();
    }
  }

  function updateChatCountLabel() {
    if (!els.aiChatCount) return;
    const count = Object.keys(loadAllChats()).length;
    els.aiChatCount.textContent = count + ' ' + (window.t('aiChatCountLabel') || '筆音檔對話');
  }

  function exportAllChats() {
    const all = loadAllChats();
    const keys = Object.keys(all);
    if (keys.length === 0) {
      window.showToast(window.t('aiChatEmpty') || '尚無可匯出的 AI 對話記錄', 'info');
      return;
    }
    const payload = {
      app: 'SpeedUp',
      exportedAt: new Date().toISOString(),
      chats: all
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'speedup-ai-chats-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
    window.showToast(window.t('aiChatExported') || '已匯出 AI 對話記錄', 'success');
  }

  function importChatsFromFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const incoming = parsed && parsed.chats && typeof parsed.chats === 'object' ? parsed.chats : parsed;
        if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
          window.showToast(window.t('aiChatImportError') || '無效的 AI 對話記錄檔案', 'error');
          return;
        }
        const all = loadAllChats();
        let importedCount = 0;
        Object.keys(incoming).forEach((fileName) => {
          const entry = incoming[fileName];
          if (entry && Array.isArray(entry.messages) && entry.messages.length > 0) {
            all[fileName] = {
              transcript: entry.transcript || '',
              messages: entry.messages,
              updatedAt: entry.updatedAt || Date.now()
            };
            importedCount++;
            if (typeof window.addHistoryEntry === 'function') {
              const hist = JSON.parse(localStorage.getItem('speedup-history') || '[]');
              if (!hist.some((h) => h.name === fileName)) {
                window.addHistoryEntry(fileName, 0);
              }
            }
          }
        });
        if (importedCount === 0) {
          window.showToast(window.t('aiChatImportError') || '無效的 AI 對話記錄檔案', 'error');
          return;
        }
        saveAllChats(all);
        if (currentFileName && all[currentFileName]) {
          loadChatForFile(currentFileName);
        }
        window.showToast((window.t('aiChatImported') || '已匯入 AI 對話記錄') + ' (' + importedCount + ')', 'success');
      } catch (err) {
        window.showToast(window.t('aiChatImportError') || '無效的 AI 對話記錄檔案', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function deleteAllChats() {
    const all = loadAllChats();
    if (Object.keys(all).length === 0) {
      window.showToast(window.t('aiChatEmpty') || '尚無可刪除的 AI 對話記錄', 'info');
      return;
    }
    if (!confirm(window.t('confirmDeleteAllAiChats') || '確定要刪除所有本機儲存的 AI 對話記錄嗎？')) {
      return;
    }
    currentTranscript = '';
    chatHistory = [];
    renderMessages();
    saveAllChats({});
    syncAiSectionVisibility();
    window.showToast(window.t('deleted') || '已刪除', 'success');
  }

  function loadCachedModels() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_MODELS_KEY) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch (e) {
      return {};
    }
  }

  function saveCachedModels() {
    try {
      localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(cachedModels));
    } catch (e) {
      console.warn('Failed to persist model cache:', e);
    }
  }

  function loadSettings() {
    const defaults = {
      activeProvider: 'gemini',
      activePromptId: 'default',
      keys: { gemini: '', openai: '', claude: '', openrouter: '' },
      models: {
        gemini: PROVIDERS.gemini.defaultModel,
        openai: PROVIDERS.openai.defaultModel,
        claude: PROVIDERS.claude.defaultModel,
        openrouter: PROVIDERS.openrouter.defaultModel
      },
      freeOnly: { gemini: true, openrouter: true }
    };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_SETTINGS_KEY) || '{}');
      const models = Object.assign({}, defaults.models, saved.models || {});
      // Migrate deprecated built-in defaults
      if (!models.gemini || /^gemini-(1\.5|2\.0|2\.5)-flash$/i.test(models.gemini)) {
        models.gemini = PROVIDERS.gemini.defaultModel;
      }
      if (models.openrouter === 'google/gemini-2.0-flash-exp:free') {
        models.openrouter = '';
      }
      return {
        activeProvider: PROVIDERS[saved.activeProvider] ? saved.activeProvider : defaults.activeProvider,
        activePromptId: saved.activePromptId || defaults.activePromptId,
        keys: Object.assign({}, defaults.keys, saved.keys || {}),
        models,
        freeOnly: Object.assign({}, defaults.freeOnly, saved.freeOnly || {})
      };
    } catch (e) {
      return defaults;
    }
  }

  function saveSettingsToStorage() {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  }

  function loadPrompts() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PROMPTS_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (e) {}
    return DEFAULT_PROMPTS.map((p) => Object.assign({}, p));
  }

  function savePromptsToStorage() {
    localStorage.setItem(STORAGE_PROMPTS_KEY, JSON.stringify(prompts));
  }

  function hasActiveApiKey() {
    return !!(settings.keys[settings.activeProvider] && settings.keys[settings.activeProvider].trim());
  }

  function getActivePrompt() {
    return prompts.find((p) => p.id === settings.activePromptId) || prompts[0];
  }

  function init() {
    if (!els.settingsBtn) return;
    bindEvents();
    renderPromptSelectors();
    syncAiSectionVisibility();
  }

  function bindEvents() {
    els.settingsBtn.addEventListener('click', openSettingsModal);
    els.closeSettings.addEventListener('click', closeSettingsModal);
    els.settingsModal.addEventListener('click', (e) => {
      if (e.target === els.settingsModal) closeSettingsModal();
    });
    if (els.aiActiveBadge) {
      els.aiActiveBadge.addEventListener('click', openSettingsModal);
    }

    els.providerTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-provider');
      if (!btn) return;
      persistCurrentProviderInputs();
      editingProvider = btn.dataset.provider;
      renderProviderPanel();
    });

    els.keyToggle.addEventListener('click', () => {
      const isPwd = els.apiKeyInput.type === 'password';
      els.apiKeyInput.type = isPwd ? 'text' : 'password';
    });

    els.freeOnlyCheckbox.addEventListener('change', () => {
      settings.freeOnly[editingProvider] = els.freeOnlyCheckbox.checked;
      renderModelSelect(editingProvider);
    });

    els.refreshModelsBtn.addEventListener('click', () => {
      persistCurrentProviderInputs();
      fetchProviderModels(editingProvider);
    });

    els.promptPresetSelect.addEventListener('change', () => {
      editingPromptId = els.promptPresetSelect.value;
      renderPromptEditor();
    });

    els.promptNewBtn.addEventListener('click', () => {
      const newId = 'custom-' + Date.now();
      const newPrompt = {
        id: newId,
        name: '自訂助手 ' + (prompts.length + 1),
        content: '請用繁體中文依據音檔內容整理重點並回答問題。'
      };
      prompts.push(newPrompt);
      editingPromptId = newId;
      savePromptsToStorage();
      renderPromptSelectors();
      renderPromptEditor();
      els.promptNameInput.focus();
    });

    els.promptSaveBtn.addEventListener('click', () => {
      const idx = prompts.findIndex((p) => p.id === editingPromptId);
      if (idx === -1) return;
      const name = (els.promptNameInput.value || '').trim();
      const content = (els.promptContentInput.value || '').trim();
      if (!name || !content) return;
      prompts[idx].name = name;
      prompts[idx].content = content;
      settings.activePromptId = prompts[idx].id;
      savePromptsToStorage();
      saveSettingsToStorage();
      renderPromptSelectors();
      window.showToast(window.t('aiPromptSaved'), 'success');
    });

    els.promptDeleteBtn.addEventListener('click', () => {
      if (prompts.length <= 1) {
        window.showToast(window.t('aiPromptMinOne'), 'info');
        return;
      }
      prompts = prompts.filter((p) => p.id !== editingPromptId);
      editingPromptId = prompts[0].id;
      if (!prompts.find((p) => p.id === settings.activePromptId)) {
        settings.activePromptId = prompts[0].id;
        saveSettingsToStorage();
      }
      savePromptsToStorage();
      renderPromptSelectors();
      renderPromptEditor();
      window.showToast(window.t('aiPromptDeleted'), 'success');
    });

    els.settingsSaveBtn.addEventListener('click', () => {
      persistCurrentProviderInputs();
      settings.activeProvider = editingProvider;
      saveSettingsToStorage();
      syncAiSectionVisibility();
      closeSettingsModal();
      window.showToast(window.t('aiSaved'), 'success');
    });

    els.aiPromptSelect.addEventListener('change', () => {
      settings.activePromptId = els.aiPromptSelect.value;
      saveSettingsToStorage();
    });

    els.aiTranscriptBtn.addEventListener('click', () => runAiTask('transcript'));
    els.aiSummaryBtn.addEventListener('click', () => runAiTask('summary'));
    els.aiChatFocusBtn.addEventListener('click', () => {
      els.aiChatInput.focus();
      els.aiChatInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    els.aiChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = (els.aiChatInput.value || '').trim();
      if (!text || isBusy) return;
      els.aiChatInput.value = '';
      runAiTask('chat', text);
    });

    els.aiCopyAllBtn.addEventListener('click', () => {
      if (chatHistory.length === 0) return;
      const allText = chatHistory.map((m) => (m.role === 'user' ? '【提問】\n' : '【AI】\n') + m.content).join('\n\n---\n\n');
      copyText(allText);
    });

    els.aiClearChatBtn.addEventListener('click', () => {
      if (chatHistory.length === 0) return;
      if (confirm(window.t('confirmDeleteHistoryWithAi') || '確定要清除此音檔的 AI 對話記錄嗎？')) {
        currentTranscript = '';
        chatHistory = [];
        renderMessages();
        saveCurrentChat();
      }
    });

    if (els.aiExportChatsBtn) {
      els.aiExportChatsBtn.addEventListener('click', exportAllChats);
    }
    if (els.aiImportChatsInput) {
      els.aiImportChatsInput.addEventListener('change', importChatsFromFile);
    }
    if (els.aiDeleteChatsBtn) {
      els.aiDeleteChatsBtn.addEventListener('click', deleteAllChats);
    }

    window.addEventListener('speedup:file-loaded', (e) => {
      const name = e.detail && e.detail.name ? e.detail.name : '';
      if (name) {
        loadChatForFile(name);
      }
      syncAiSectionVisibility();
    });
  }

  function openSettingsModal() {
    editingProvider = settings.activeProvider || 'gemini';
    editingPromptId = settings.activePromptId || prompts[0].id;
    renderProviderPanel();
    renderPromptSelectors();
    renderPromptEditor();
    updateChatCountLabel();
    els.settingsModal.hidden = false;
  }

  function closeSettingsModal() {
    els.settingsModal.hidden = true;
  }

  function persistCurrentProviderInputs() {
    settings.keys[editingProvider] = (els.apiKeyInput.value || '').trim();
    if (PROVIDERS[editingProvider].supportsFreeFilter) {
      settings.freeOnly[editingProvider] = els.freeOnlyCheckbox.checked;
    }
    if (els.modelSelect.value) {
      settings.models[editingProvider] = els.modelSelect.value;
    }
  }

  function renderProviderPanel() {
    const prov = PROVIDERS[editingProvider];
    els.providerTabs.querySelectorAll('.btn-provider').forEach((btn) => {
      const p = btn.dataset.provider;
      btn.classList.toggle('active', p === editingProvider);
      btn.classList.toggle('has-key', !!(settings.keys[p] && settings.keys[p].trim()));
    });

    els.apiKeyInput.type = 'password';
    els.apiKeyInput.value = settings.keys[editingProvider] || '';

    if (prov.supportsFreeFilter) {
      els.freeOnlyRow.hidden = false;
      els.freeOnlyCheckbox.checked = settings.freeOnly[editingProvider] !== false;
    } else {
      els.freeOnlyRow.hidden = true;
    }

    renderModelSelect(editingProvider);

    const hasCache = Array.isArray(cachedModels[editingProvider]) && cachedModels[editingProvider].length > 0;
    if (!hasCache) {
      if (editingProvider === 'openrouter' || (editingProvider === 'gemini' && settings.keys.gemini)) {
        fetchProviderModels(editingProvider, true);
      }
    }
  }

  function getModelsForProvider(provider) {
    const prov = PROVIDERS[provider];
    const freeOnly = prov.supportsFreeFilter && settings.freeOnly[provider] !== false;
    const live = cachedModels[provider];
    if (live && live.length > 0) {
      if (freeOnly) {
        const filtered = live.filter((m) => m.isFree);
        if (filtered.length > 0) return filtered;
      } else {
        return live;
      }
    }
    return freeOnly && prov.freeModels ? prov.freeModels : prov.allModels;
  }

  function renderModelSelect(provider) {
    const list = getModelsForProvider(provider).slice();
    const savedModel = settings.models[provider];

    if (savedModel && !list.some((m) => m.id === savedModel)) {
      list.unshift({ id: savedModel, label: savedModel });
    }

    if (list.length === 0) {
      els.modelSelect.innerHTML = '<option value="">請點擊「重新整理模型清單」載入模型...</option>';
      return;
    }

    els.modelSelect.innerHTML = list.map((m) =>
      '<option value="' + escapeHtml(m.id) + '">' + escapeHtml(m.label || m.id) + '</option>'
    ).join('');

    if (savedModel && list.some((m) => m.id === savedModel)) {
      els.modelSelect.value = savedModel;
    } else {
      els.modelSelect.value = list[0].id;
      settings.models[provider] = list[0].id;
    }
  }

  async function fetchProviderModels(provider, silent) {
    const apiKey = settings.keys[provider];
    els.refreshModelsBtn.disabled = true;
    try {
      let models = [];
      if (provider === 'gemini') {
        if (!apiKey) throw new Error('Missing Gemini API Key');
        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        models = (data.models || [])
          .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
          .map((m) => {
            const id = (m.name || '').replace(/^models\//, '');
            const isFree = /flash|gemma/i.test(id) && !/pro-vision|ultra/i.test(id);
            return { id, label: (m.displayName || id) + (isFree ? ' (Free)' : ''), isFree };
          })
          .filter((m) => /^gemini|^gemma/i.test(m.id))
          .sort((a, b) => {
            const score = (id) => (id === 'gemini-3.5-flash-lite' ? 3 : /flash-lite/i.test(id) ? 2 : /flash/i.test(id) ? 1 : 0);
            return score(b.id) - score(a.id);
          });
      } else if (provider === 'openrouter') {
        const headers = apiKey ? { 'Authorization': 'Bearer ' + apiKey } : {};
        const res = await fetch('https://openrouter.ai/api/v1/models', { headers });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        models = (data.data || []).map((m) => {
          const isFree = (m.id && m.id.endsWith(':free')) ||
            (m.pricing && String(m.pricing.prompt) === '0' && String(m.pricing.completion) === '0');
          const inputMods = (m.architecture && Array.isArray(m.architecture.input_modalities))
            ? m.architecture.input_modalities
            : [];
          const supportsAudio = inputMods.includes('audio') || /gemini|audio|omni|voxtral/i.test(m.id || '');
          const audioTag = supportsAudio ? '🎙️ ' : '';
          return {
            id: m.id,
            label: audioTag + (m.name || m.id) + (isFree && !(m.name || '').toLowerCase().includes('free') ? ' (Free)' : ''),
            isFree,
            supportsAudio
          };
        }).sort((a, b) => Number(b.supportsAudio) - Number(a.supportsAudio));
      } else if (provider === 'openai') {
        if (!apiKey) throw new Error('Missing OpenAI API Key');
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { 'Authorization': 'Bearer ' + apiKey }
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        models = (data.data || [])
          .filter((m) => /^gpt-4|^gpt-5|^o[134]/i.test(m.id) && !/realtime|audio-preview|transcribe|tts/i.test(m.id))
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((m) => ({ id: m.id, label: m.id, isFree: false }));
      } else {
        models = PROVIDERS.claude.allModels.map((m) => Object.assign({ isFree: false }, m));
      }

      if (models.length > 0) {
        cachedModels[provider] = models;
        saveCachedModels();
        if (editingProvider === provider) {
          renderModelSelect(provider);
        }
        if (!silent) {
          window.showToast(window.t('aiModelsUpdated') + ' (' + models.length + ')', 'success');
        }
      } else if (!silent) {
        window.showToast(window.t('aiModelsError'), 'info');
      }
    } catch (e) {
      console.warn('Fetch models failed:', e);
      if (!silent) {
        window.showToast(window.t('aiModelsError'), 'info');
      }
    } finally {
      els.refreshModelsBtn.disabled = false;
    }
  }

  function renderPromptSelectors() {
    const html = prompts.map((p) =>
      '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</option>'
    ).join('');
    if (els.promptPresetSelect) {
      els.promptPresetSelect.innerHTML = html;
      els.promptPresetSelect.value = editingPromptId;
    }
    if (els.aiPromptSelect) {
      els.aiPromptSelect.innerHTML = html;
      if (!prompts.some((p) => p.id === settings.activePromptId)) {
        settings.activePromptId = prompts[0].id;
      }
      els.aiPromptSelect.value = settings.activePromptId;
    }
  }

  function renderPromptEditor() {
    const preset = prompts.find((p) => p.id === editingPromptId) || prompts[0];
    if (!preset) return;
    editingPromptId = preset.id;
    els.promptPresetSelect.value = preset.id;
    els.promptNameInput.value = preset.name;
    els.promptContentInput.value = preset.content;
  }

  function syncAiSectionVisibility() {
    const file = typeof window.getCurrentFile === 'function' ? window.getCurrentFile() : null;
    const configured = hasActiveApiKey();
    const hasRecalledChat = chatHistory.length > 0;
    if (els.aiSection) {
      els.aiSection.hidden = !((configured && (file || currentFileName)) || hasRecalledChat);
    }
    if (els.settingsBtn) {
      els.settingsBtn.classList.toggle('ai-configured', configured);
    }
    if (els.aiActiveBadge) {
      if (configured) {
        const provName = PROVIDERS[settings.activeProvider].name;
        const modelId = settings.models[settings.activeProvider] || PROVIDERS[settings.activeProvider].defaultModel;
        els.aiActiveBadge.textContent = provName + ' · ' + modelId;
      } else {
        els.aiActiveBadge.textContent = window.t('aiSettings');
      }
    }
  }

  function setBusy(busy, statusText) {
    isBusy = busy;
    els.aiTranscriptBtn.disabled = busy;
    els.aiSummaryBtn.disabled = busy;
    els.aiSendBtn.disabled = busy;
    if (els.aiStatus) {
      els.aiStatus.hidden = !busy;
      els.aiStatus.textContent = statusText || window.t('aiThinking');
    }
  }

  async function fileToBase64(file) {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  async function transcribeWithOpenAI(file, apiKey) {
    const form = new FormData();
    const fileName = file.type === 'audio/wav' && !file.name.endsWith('.wav')
      ? file.name.replace(/\.[^.]+$/, '') + '.wav'
      : file.name;
    form.append('file', file, fileName);
    form.append('model', 'whisper-1');
    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + apiKey },
      body: form
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error('OpenAI Whisper HTTP ' + res.status + ': ' + errText.slice(0, 160));
    }
    const data = await res.json();
    return (data.text || '').trim();
  }

  async function callGemini({ apiKey, model, systemPrompt, audioFile, messages }) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);

    const contents = [];
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const parts = [];
      if (i === 0 && audioFile && !currentTranscript) {
        const base64 = await fileToBase64(audioFile);
        parts.push({
          inlineData: {
            mimeType: audioFile.type || 'audio/wav',
            data: base64
          }
        });
      }
      parts.push({ text: msg.content });
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts
      });
    }

    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error('Gemini HTTP ' + res.status + ': ' + errText.slice(0, 180));
    }
    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (!text) throw new Error('Gemini returned empty response');
    return text;
  }

  async function callOpenAICompatible({ endpoint, apiKey, model, systemPrompt, messages, extraHeaders }) {
    const apiMessages = [{ role: 'system', content: systemPrompt }].concat(
      messages.map((m) => ({ role: m.role, content: m.content }))
    );
    const headers = Object.assign({
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    }, extraHeaders || {});

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model, messages: apiMessages })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error('HTTP ' + res.status + ': ' + errText.slice(0, 180));
    }
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || '';
    if (!text.trim()) throw new Error('Model returned empty response');
    return text.trim();
  }

  async function callClaude({ apiKey, model, systemPrompt, messages }) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content }))
      })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error('Claude HTTP ' + res.status + ': ' + errText.slice(0, 180));
    }
    const data = await res.json();
    const text = (data.content || []).map((c) => c.text || '').join('').trim();
    if (!text) throw new Error('Claude returned empty response');
    return text;
  }

  async function pickWorkingGeminiModel(apiKey) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey));
    if (!res.ok) return null;
    const data = await res.json();
    const candidates = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => (m.name || '').replace(/^models\//, ''))
      .filter((id) => /^gemini-/i.test(id));
    return candidates.find((id) => id === 'gemini-3.5-flash-lite') ||
      candidates.find((id) => /flash-lite/i.test(id)) ||
      candidates.find((id) => /flash/i.test(id)) ||
      candidates[0] || null;
  }

  async function callGeminiWithAutoFallback(opts) {
    try {
      return await callGemini(opts);
    } catch (e) {
      if (e && /HTTP 404/.test(e.message || '')) {
        const discovered = await pickWorkingGeminiModel(opts.apiKey);
        if (discovered && discovered !== opts.model) {
          settings.models.gemini = discovered;
          saveSettingsToStorage();
          syncAiSectionVisibility();
          return await callGemini(Object.assign({}, opts, { model: discovered }));
        }
      }
      throw e;
    }
  }

  async function ensureTranscriptForTextProvider(file, openRouterAudioErr) {
    if (currentTranscript) return currentTranscript;

    if (settings.keys.openai) {
      setBusy(true, '正在透過 OpenAI Whisper 辨識語音...');
      currentTranscript = await transcribeWithOpenAI(file, settings.keys.openai);
      return currentTranscript;
    }
    if (settings.keys.gemini) {
      setBusy(true, '正在透過 Gemini 辨識語音...');
      currentTranscript = await callGeminiWithAutoFallback({
        apiKey: settings.keys.gemini,
        model: settings.models.gemini || PROVIDERS.gemini.defaultModel,
        systemPrompt: '你是精準的語音轉文字助手。',
        audioFile: file,
        messages: [{ role: 'user', content: '請將這段音檔完整轉錄為繁體中文逐字稿，適度分段並加上標點符號。' }]
      });
      return currentTranscript;
    }
    if (openRouterAudioErr) {
      throw new Error('所選的 OpenRouter 模型不支援直接讀取音檔（' + openRouterAudioErr + '）。請在設定中改選標有 🎙️ 的語音模型，或同時填入 Gemini／OpenAI API Key 協助轉錄。');
    }
    throw new Error('目前選擇的模型無法直接讀取原始音檔，請同時在設定中填入 Gemini 或 OpenAI API Key 協助語音轉文字。');
  }

  async function runAiTask(type, userQuestion) {
    if (isBusy) return;
    if (!hasActiveApiKey()) {
      window.showToast(window.t('aiNoKey'), 'info');
      openSettingsModal();
      return;
    }
    const rawFile = typeof window.getCurrentFile === 'function' ? window.getCurrentFile() : null;
    const file = (rawFile && rawFile.name === currentFileName) ? rawFile : null;
    const hasContext = !!(currentTranscript || chatHistory.length > 0);
    if (!file && (!hasContext || type === 'transcript')) {
      window.showToast(window.t('aiNeedAudio'), 'info');
      return;
    }

    const provider = settings.activeProvider;
    const apiKey = settings.keys[provider];
    const model = settings.models[provider] || PROVIDERS[provider].defaultModel;
    const preset = getActivePrompt();

    let displayUserMsg = '';
    let promptInstruction = '';
    if (type === 'transcript') {
      displayUserMsg = window.t('aiTranscriptBtn');
      promptInstruction = '請將這段音檔完整轉錄為逐字稿（使用繁體中文，保留原意並加上標點與段落）。';
    } else if (type === 'summary') {
      displayUserMsg = window.t('aiSummaryBtn');
      promptInstruction = '請針對這段音檔內容，以清楚的繁體中文重點列點（Bullet Points）整理摘要，包含關鍵資訊與待辦事項。';
    } else {
      displayUserMsg = userQuestion;
      promptInstruction = userQuestion;
    }

    chatHistory.push({ role: 'user', content: displayUserMsg, internalPrompt: promptInstruction });
    renderMessages();
    setBusy(true, PROVIDERS[provider].name + ' (' + model + ') ' + window.t('aiThinking'));

    try {
      let reply = '';
      if (provider === 'gemini') {
        const apiMsgs = chatHistory.map((m, idx) => {
          let text = m.internalPrompt || m.content;
          if (idx === 0 && currentTranscript) {
            text = '【音檔逐字稿】\n' + currentTranscript + '\n\n【需求】\n' + text;
          }
          return { role: m.role, content: text };
        });
        reply = await callGeminiWithAutoFallback({
          apiKey,
          model,
          systemPrompt: preset.content,
          audioFile: file,
          messages: apiMsgs
        });
        if (type === 'transcript') {
          currentTranscript = reply;
        }
      } else if (provider === 'openai') {
        const transcript = file ? await ensureTranscriptForTextProvider(file) : currentTranscript;
        if (type === 'transcript') {
          reply = transcript;
        } else {
          const apiMsgs = buildTextProviderMessages(transcript);
          reply = await callOpenAICompatible({
            endpoint: 'https://api.openai.com/v1/chat/completions',
            apiKey,
            model,
            systemPrompt: preset.content,
            messages: apiMsgs
          });
        }
      } else if (provider === 'claude') {
        const transcript = file ? await ensureTranscriptForTextProvider(file) : currentTranscript;
        if (type === 'transcript') {
          reply = transcript;
        } else {
          const apiMsgs = buildTextProviderMessages(transcript);
          reply = await callClaude({
            apiKey,
            model,
            systemPrompt: preset.content,
            messages: apiMsgs
          });
        }
      } else if (provider === 'openrouter') {
        let openRouterAudioErr = '';
        if (file && !currentTranscript) {
          try {
            const base64 = await fileToBase64(file);
            const fmt = (file.type || '').includes('mp3') || (file.type || '').includes('mpeg') ? 'mp3' : 'wav';
            const orMessages = [{ role: 'system', content: preset.content }];
            for (let i = 0; i < chatHistory.length; i++) {
              const m = chatHistory[i];
              const text = m.internalPrompt || m.content;
              if (i === 0) {
                orMessages.push({
                  role: 'user',
                  content: [
                    { type: 'text', text: text },
                    { type: 'input_audio', input_audio: { data: base64, format: fmt } }
                  ]
                });
              } else {
                orMessages.push({ role: m.role, content: text });
              }
            }
            const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + apiKey,
                'HTTP-Referer': window.location.origin,
                'X-Title': 'SpeedUp'
              },
              body: JSON.stringify({ model, messages: orMessages })
            });
            if (res.ok) {
              const data = await res.json();
              reply = (data.choices?.[0]?.message?.content || '').trim();
              if (type === 'transcript' && reply) currentTranscript = reply;
            } else {
              const errText = await res.text();
              openRouterAudioErr = 'HTTP ' + res.status + ' ' + errText.slice(0, 120);
            }
          } catch (e) {
            openRouterAudioErr = e && e.message ? e.message : 'audio request failed';
          }
        }
        if (!reply) {
          const transcript = file ? await ensureTranscriptForTextProvider(file, openRouterAudioErr) : currentTranscript;
          if (type === 'transcript') {
            reply = transcript;
          } else {
            const apiMsgs = buildTextProviderMessages(transcript);
            reply = await callOpenAICompatible({
              endpoint: 'https://openrouter.ai/api/v1/chat/completions',
              apiKey,
              model,
              systemPrompt: preset.content,
              messages: apiMsgs,
              extraHeaders: {
                'HTTP-Referer': window.location.origin,
                'X-Title': 'SpeedUp'
              }
            });
          }
        }
      }

      chatHistory.push({
        role: 'assistant',
        content: reply,
        meta: PROVIDERS[provider].name + ' · ' + model
      });
      renderMessages();
      saveCurrentChat();
    } catch (err) {
      console.error('AI error:', err);
      chatHistory.push({
        role: 'assistant',
        content: '⚠️ ' + (err.message || 'AI 呼叫失敗'),
        meta: PROVIDERS[provider].name + ' · ' + model,
        isError: true
      });
      renderMessages();
      window.showToast(window.t('error'), 'error');
    } finally {
      setBusy(false);
    }
  }

  function buildTextProviderMessages(transcript) {
    return chatHistory.map((m, idx) => {
      let text = m.internalPrompt || m.content;
      if (idx === 0 && transcript) {
        text = '【音檔逐字稿】\n' + transcript + '\n\n【使用者需求】\n' + text;
      }
      return { role: m.role, content: text };
    });
  }

  function renderMessages() {
    if (!els.aiMessages) return;
    if (chatHistory.length === 0) {
      els.aiMessages.innerHTML = '';
      return;
    }

    els.aiMessages.innerHTML = chatHistory.map((msg, idx) => {
      const isUser = msg.role === 'user';
      const actions = !isUser
        ? '<div class="ai-msg-actions">' +
            '<span class="ai-msg-meta">' + escapeHtml(msg.meta || '') + '</span>' +
            '<div class="ai-msg-btns">' +
              '<button type="button" class="btn-ai-mini" data-action="copy" data-index="' + idx + '">' + escapeHtml(window.t('aiCopy')) + '</button>' +
              '<button type="button" class="btn-ai-mini" data-action="share" data-index="' + idx + '">' + escapeHtml(window.t('aiShare')) + '</button>' +
            '</div>' +
          '</div>'
        : '';
      return '<div class="ai-msg ' + (isUser ? 'ai-msg-user' : 'ai-msg-assistant') + (msg.isError ? ' ai-msg-error' : '') + '">' +
        '<div class="ai-msg-text">' + escapeHtml(msg.content) + '</div>' +
        actions +
        '</div>';
    }).join('');

    els.aiMessages.querySelectorAll('.btn-ai-mini').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        const msg = chatHistory[idx];
        if (!msg) return;
        if (btn.dataset.action === 'copy') {
          copyText(msg.content);
        } else if (btn.dataset.action === 'share') {
          shareText(currentFileName || 'SpeedUp AI', msg.content);
        }
      });
    });

    els.aiMessages.scrollTop = els.aiMessages.scrollHeight;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      window.showToast(window.t('aiCopied'), 'success');
    } catch (e) {
      window.showToast(window.t('error'), 'error');
    }
  }

  async function shareText(title, text) {
    if (window.SpeedUpAndroid && typeof window.SpeedUpAndroid.shareText === 'function') {
      try {
        window.SpeedUpAndroid.shareText(title, text);
        return;
      } catch (e) {}
    }
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    copyText(text);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  window.getAiChatCountForFile = function(fileName) {
    const all = loadAllChats();
    const entry = fileName ? all[fileName] : null;
    return entry && Array.isArray(entry.messages) ? entry.messages.length : 0;
  };

  window.deleteAiChatForFile = deleteChatForFile;

  window.openAiChatForFile = function(fileName) {
    loadChatForFile(fileName);
    syncAiSectionVisibility();
    if (els.aiSection && !els.aiSection.hidden) {
      els.aiSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
