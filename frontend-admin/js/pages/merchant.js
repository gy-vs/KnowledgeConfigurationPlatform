/**
 * 商家知识页面 - 模块化控制器
 * @module MerchantPage
 */
(function (global) {
  'use strict';

  var Utils = App.Utils;
  var Table = App.Table;
  var Modal = App.Modal;
  var Select = App.Select;

  // ====================== 页面状态 ======================
  var state = {
    merchants: [],
    currentMerchantId: '',
    editingMerchantId: null,
    editingKnowledgeId: null
  };

  // ====================== DOM 元素缓存 ======================
  var elements = {};

  function cacheElements() {
    elements = {
      // 商家相关
      btnAddMerchant: document.getElementById('btnAddMerchant'),
      merchantTableBody: document.getElementById('merchantTableBody'),
      merchantModal: document.getElementById('merchantModal'),
      merchantModalTitle: document.getElementById('merchantModalTitle'),
      merchantFormIdWrap: document.getElementById('merchantFormIdWrap'),
      merchantFormId: document.getElementById('merchantFormId'),
      merchantFormName: document.getElementById('merchantFormName'),
      merchantModalCancel: document.getElementById('merchantModalCancel'),
      merchantModalSubmit: document.getElementById('merchantModalSubmit'),
      // 知识相关
      merchantSelect: document.getElementById('merchantSelect'),
      btnAddKnowledge: document.getElementById('btnAddKnowledge'),
      knowledgeEmpty: document.getElementById('knowledgeEmpty'),
      knowledgeBlock: document.getElementById('knowledgeBlock'),
      knowledgeTableBody: document.getElementById('knowledgeTableBody'),
      knowledgeModal: document.getElementById('knowledgeModal'),
      knowledgeModalTitle: document.getElementById('knowledgeModalTitle'),
      knowledgeFormMerchantWrap: document.getElementById('knowledgeFormMerchantWrap'),
      knowledgeFormMerchant: document.getElementById('knowledgeFormMerchant'),
      formStandardQ: document.getElementById('formStandardQ'),
      formSimilarQ: document.getElementById('formSimilarQ'),
      formAnswer: document.getElementById('formAnswer'),
      knowledgeModalCancel: document.getElementById('knowledgeModalCancel'),
      knowledgeModalSubmit: document.getElementById('knowledgeModalSubmit')
    };
  }

  // ====================== 商家管理 ======================
  var MerchantManager = {
    render: function () {
      state.merchants = MockStore.getMerchants();
      var tbody = elements.merchantTableBody;
      
      Table.render(tbody, state.merchants, function (m) {
        return '<td class="font-mono text-sm text-slate-700">' + Utils.escapeHtml(m.id) + '</td>' +
          '<td class="text-slate-800">' + Utils.escapeHtml(m.name) + '</td>' +
          '<td class="text-right">' +
            '<button type="button" class="btn-link m-edit mr-2" data-id="' + m.id + '">编辑</button>' +
            '<button type="button" class="btn-link btn-link-danger m-delete" data-id="' + m.id + '">删除</button>' +
          '</td>';
      }, this.bindTableEvents.bind(this));
    },

    bindTableEvents: function (tbody) {
      var self = this;
      tbody.querySelectorAll('.m-edit').forEach(function (btn) {
        btn.addEventListener('click', function () {
          self.openModal(btn.dataset.id);
        });
      });
      tbody.querySelectorAll('.m-delete').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Confirm.show('确定删除该商家？其下知识将一并清除。', function () {
            MockStore.deleteMerchant(btn.dataset.id);
            if (state.currentMerchantId === btn.dataset.id) {
              state.currentMerchantId = '';
            }
            self.render();
            self.fillSelect();
            KnowledgeManager.fillFormSelect();
            KnowledgeManager.render();
            Toast.show('商家删除成功', 'success');
          });
        });
      });
    },

    fillSelect: function () {
      state.merchants = MockStore.getMerchants();
      var options = state.merchants.map(function (m) {
        return { value: m.id, label: m.name + '（' + m.id + '）' };
      });
      Select.fill(elements.merchantSelect, options, '全部商家', state.currentMerchantId);
    },

    openModal: function (id) {
      state.editingMerchantId = id || null;
      elements.merchantModalTitle.textContent = id ? '编辑商家' : '新增商家';
      
      if (id) {
        elements.merchantFormIdWrap.style.display = 'block';
        elements.merchantFormId.disabled = true;
        var m = state.merchants.find(function (x) { return x.id === id; });
        if (m) {
          elements.merchantFormId.value = m.id;
          elements.merchantFormName.value = m.name;
        }
      } else {
        elements.merchantFormIdWrap.style.display = 'block';
        elements.merchantFormId.disabled = false;
        elements.merchantFormId.value = '';
        elements.merchantFormName.value = '';
      }
      elements.merchantModal.style.display = 'flex';
    },

    closeModal: function () {
      elements.merchantModal.style.display = 'none';
      state.editingMerchantId = null;
    },

    save: function () {
      var name = elements.merchantFormName.value.trim();
      if (!name) {
        Toast.show('请填写商家名称', 'error');
        return;
      }
      
      if (state.editingMerchantId) {
        MockStore.updateMerchant(state.editingMerchantId, name);
        Toast.show('商家信息更新成功', 'success');
      } else {
        var id = elements.merchantFormId.value.trim();
        MockStore.createMerchant(name, id || undefined);
        Toast.show('商家创建成功', 'success');
      }
      
      this.closeModal();
      this.render();
      this.fillSelect();
      KnowledgeManager.fillFormSelect();
      KnowledgeManager.render();
    }
  };

  // ====================== 知识管理 ======================
  var KnowledgeManager = {
    render: function () {
      var list = [];
      var merchantLabel = {};
      
      MockStore.getMerchants().forEach(function (m) {
        merchantLabel[m.id] = m.name + '（' + m.id + '）';
      });
      
      if (state.currentMerchantId) {
        list = MockStore.getMerchantKnowledge(state.currentMerchantId).map(function (k) {
          return {
            merchantId: state.currentMerchantId,
            merchantName: merchantLabel[state.currentMerchantId] || state.currentMerchantId,
            data: k
          };
        });
      } else {
        MockStore.getMerchants().forEach(function (m) {
          MockStore.getMerchantKnowledge(m.id).forEach(function (k) {
            list.push({
              merchantId: m.id,
              merchantName: merchantLabel[m.id] || m.id,
              data: k
            });
          });
        });
      }

      Table.toggleEmpty(elements.knowledgeEmpty, elements.knowledgeBlock, list.length === 0);
      
      if (list.length === 0) {
        elements.knowledgeTableBody.innerHTML = '';
        return;
      }

      Table.render(elements.knowledgeTableBody, list, function (row) {
        var k = row.data;
        return '<td class="text-subtle text-sm">' + Utils.escapeHtml(row.merchantName) + '</td>' +
          '<td class="text-obsidian">' + Utils.escapeHtml(k.standardQ || '') + '</td>' +
          '<td class="text-subtle">' + Utils.escapeHtml((k.similarQs || []).join('；')) + '</td>' +
          '<td class="text-charcoal max-w-xs truncate">' + Utils.escapeHtml(k.answer || '') + '</td>' +
          '<td class="text-right">' +
            '<button type="button" class="btn-link edit-btn mr-2" data-id="' + k.id + '" data-mid="' + row.merchantId + '">编辑</button>' +
            '<button type="button" class="btn-link btn-link-danger delete-btn" data-id="' + k.id + '" data-mid="' + row.merchantId + '">删除</button>' +
          '</td>';
      }, this.bindTableEvents.bind(this));
    },

    bindTableEvents: function (tbody) {
      var self = this;
      tbody.querySelectorAll('.edit-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mid = btn.dataset.mid || state.currentMerchantId;
          if (mid) {
            state.currentMerchantId = mid;
            elements.merchantSelect.value = mid;
          }
          self.openModal(btn.dataset.id);
        });
      });
      tbody.querySelectorAll('.delete-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mid = btn.dataset.mid || state.currentMerchantId;
          Confirm.show('确定删除这条知识？', function () {
            MockStore.deleteMerchantKnowledge(mid, btn.dataset.id);
            self.render();
            Toast.show('知识删除成功', 'success');
          });
        });
      });
    },

    fillFormSelect: function () {
      var merchants = MockStore.getMerchants();
      var options = merchants.map(function (m) {
        return { value: m.id, label: m.name + '（' + m.id + '）' };
      });
      Select.fill(elements.knowledgeFormMerchant, options, '请选择要添加知识的商家');
    },

    openModal: function (id) {
      state.editingKnowledgeId = id || null;
      elements.knowledgeModalTitle.textContent = id ? '编辑知识' : '新增知识';
      
      if (id) {
        elements.knowledgeFormMerchantWrap.style.display = 'none';
        var list = MockStore.getMerchantKnowledge(state.currentMerchantId);
        var k = list.find(function (x) { return x.id === id; });
        if (k) {
          elements.formStandardQ.value = k.standardQ || '';
          elements.formSimilarQ.value = (k.similarQs || []).join('\n');
          elements.formAnswer.value = k.answer || '';
        }
      } else {
        elements.knowledgeFormMerchantWrap.style.display = 'block';
        this.fillFormSelect();
        elements.knowledgeFormMerchant.value = '';
        elements.formStandardQ.value = '';
        elements.formSimilarQ.value = '';
        elements.formAnswer.value = '';
      }
      elements.knowledgeModal.style.display = 'flex';
    },

    closeModal: function () {
      elements.knowledgeModal.style.display = 'none';
      state.editingKnowledgeId = null;
    },

    save: function () {
      var standardQ = elements.formStandardQ.value.trim();
      var similarQs = elements.formSimilarQ.value.trim().split(/\n/).map(function (s) {
        return s.trim();
      }).filter(Boolean);
      var answer = elements.formAnswer.value.trim();
      
      if (!standardQ) {
        Toast.show('请填写标准问', 'error');
        return;
      }
      
      var merchantId = state.editingKnowledgeId
        ? state.currentMerchantId
        : (elements.knowledgeFormMerchant.value || '').trim();
      
      if (!merchantId) {
        Toast.show('请选择要添加知识的商家', 'error');
        return;
      }
      
      if (state.editingKnowledgeId) {
        MockStore.updateMerchantKnowledge(merchantId, state.editingKnowledgeId, {
          standardQ: standardQ,
          similarQs: similarQs,
          answer: answer
        });
        Toast.show('知识更新成功', 'success');
      } else {
        MockStore.addMerchantKnowledge(merchantId, {
          standardQ: standardQ,
          similarQs: similarQs,
          answer: answer
        });
        Toast.show('知识创建成功', 'success');
      }
      
      this.closeModal();
      this.render();
    }
  };

  // ====================== 事件绑定 ======================
  function bindEvents() {
    // 商家相关
    elements.btnAddMerchant.addEventListener('click', function () {
      MerchantManager.openModal();
    });
    elements.merchantModalCancel.addEventListener('click', function () {
      MerchantManager.closeModal();
    });
    elements.merchantModalSubmit.addEventListener('click', function () {
      MerchantManager.save();
    });
    Modal.bindOverlayClose(elements.merchantModal, function () {
      MerchantManager.closeModal();
    });

    // 知识相关
    elements.merchantSelect.addEventListener('change', function () {
      state.currentMerchantId = elements.merchantSelect.value || '';
      KnowledgeManager.render();
    });
    elements.btnAddKnowledge.addEventListener('click', function () {
      KnowledgeManager.openModal();
    });
    elements.knowledgeModalCancel.addEventListener('click', function () {
      KnowledgeManager.closeModal();
    });
    elements.knowledgeModalSubmit.addEventListener('click', function () {
      KnowledgeManager.save();
    });
    Modal.bindOverlayClose(elements.knowledgeModal, function () {
      KnowledgeManager.closeModal();
    });
  }

  // ====================== 初始化 ======================
  function init() {
    cacheElements();
    bindEvents();
    MerchantManager.render();
    MerchantManager.fillSelect();
    KnowledgeManager.render();
  }

  // ====================== 导出模块 ======================
  global.MerchantPage = {
    init: init,
    state: state,
    MerchantManager: MerchantManager,
    KnowledgeManager: KnowledgeManager
  };

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(window);
