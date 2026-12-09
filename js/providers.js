/* AI 제공사 설정
   free: 신용카드 없이 쓸 수 있는 무료 등급이 있는 곳
   브라우저에서 직접 호출(CORS)되는지는 2026-12-09에 실제로 확인했습니다.
   Cerebras는 브라우저 직접 호출이 차단되어 넣지 않았습니다. */

window.PROVIDERS = [
  {
    id:'gemini', name:'Google Gemini', free:true, recommend:true,
    model:'gemini-2.0-flash',
    keyUrl:'https://aistudio.google.com/apikey',
    keyHint:'Google AI Studio에서 로그인 후 바로 발급됩니다. 신용카드가 필요 없습니다.',
    note:'무료 등급이 가장 넉넉합니다. 한국어 품질도 좋습니다.',
    build:function (key, sys, q) {
      return {
        url:'https://generativelanguage.googleapis.com/v1beta/models/' + this.model +
            ':generateContent?key=' + encodeURIComponent(key),
        headers:{ 'content-type':'application/json' },
        body:{ system_instruction:{ parts:[{ text:sys }] },
               contents:[{ role:'user', parts:[{ text:q }] }],
               generationConfig:{ maxOutputTokens:1800, temperature:0.2 } }
      };
    },
    read:function (j) {
      var c = j.candidates && j.candidates[0];
      if (!c) return '';
      return (c.content && c.content.parts || []).map(function (p) { return p.text || ''; }).join('');
    }
  },
  {
    id:'groq', name:'Groq', free:true, recommend:true,
    model:'llama-3.3-70b-versatile',
    keyUrl:'https://console.groq.com/keys',
    keyHint:'Groq Console에서 가입 후 발급합니다. 신용카드가 필요 없습니다.',
    note:'응답이 매우 빠릅니다. 하루 요청 수에 제한이 있습니다.',
    build:function (key, sys, q) { return oai('https://api.groq.com/openai/v1/chat/completions', this.model, key, sys, q); },
    read:oaiRead
  },
  {
    id:'openrouter', name:'OpenRouter', free:true,
    model:'meta-llama/llama-3.3-70b-instruct:free',
    keyUrl:'https://openrouter.ai/keys',
    keyHint:'가입 후 키를 발급하면 이름이 :free로 끝나는 모델을 무료로 쓸 수 있습니다.',
    note:'여러 모델을 한 키로 바꿔 쓸 수 있습니다. 무료 모델은 하루 요청 수가 적습니다.',
    build:function (key, sys, q) {
      var o = oai('https://openrouter.ai/api/v1/chat/completions', this.model, key, sys, q);
      o.headers['HTTP-Referer'] = location.origin;
      o.headers['X-Title'] = 'Digital Asset Giving Advisor';
      return o;
    },
    read:oaiRead
  },
  {
    id:'mistral', name:'Mistral', free:true,
    model:'mistral-small-latest',
    keyUrl:'https://console.mistral.ai/api-keys',
    keyHint:'La Plateforme에 가입하면 무료 등급으로 키를 발급할 수 있습니다.',
    note:'유럽 사업자입니다. 한국어는 위 두 곳보다 약할 수 있습니다.',
    build:function (key, sys, q) { return oai('https://api.mistral.ai/v1/chat/completions', this.model, key, sys, q); },
    read:oaiRead
  },
  {
    id:'anthropic', name:'Anthropic Claude', free:false,
    model:'claude-sonnet-5',
    keyUrl:'https://console.anthropic.com/settings/keys',
    keyHint:'유료입니다. 콘솔에서 결제수단을 등록한 뒤 키를 발급합니다.',
    note:'긴 문서를 다루는 답변 품질이 좋습니다.',
    build:function (key, sys, q) {
      return {
        url:'https://api.anthropic.com/v1/messages',
        headers:{ 'content-type':'application/json', 'x-api-key':key,
                  'anthropic-version':'2023-06-01',
                  'anthropic-dangerous-direct-browser-access':'true' },
        body:{ model:this.model, max_tokens:1800, system:sys,
               messages:[{ role:'user', content:q }] }
      };
    },
    read:function (j) {
      return (j.content || []).map(function (c) { return c.text || ''; }).join('');
    }
  },
  {
    id:'openai', name:'OpenAI', free:false,
    model:'gpt-4o-mini',
    keyUrl:'https://platform.openai.com/api-keys',
    keyHint:'유료입니다. 플랫폼에서 결제수단을 등록한 뒤 키를 발급합니다.',
    note:'무료 체험 크레딧은 계정에 따라 다릅니다.',
    build:function (key, sys, q) { return oai('https://api.openai.com/v1/chat/completions', this.model, key, sys, q); },
    read:oaiRead
  }
];

/* OpenAI 호환 규격 — Groq · OpenRouter · Mistral · OpenAI 공통 */
function oai(url, model, key, sys, q) {
  return {
    url:url,
    headers:{ 'content-type':'application/json', authorization:'Bearer ' + key },
    body:{ model:model, max_tokens:1800, temperature:0.2,
           messages:[{ role:'system', content:sys }, { role:'user', content:q }] }
  };
}
function oaiRead(j) {
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
}
