require('../js/mock.js');

describe('MockStore 单元测试', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.resetModules();
    require('../js/mock.js');
  });

  describe('商家管理', () => {
    it('创建商家后，商家列表应包含新商家', () => {
      const initialCount = window.MockStore.getMerchants().length;
      const newMerchant = window.MockStore.createMerchant('测试商家');
      const merchants = window.MockStore.getMerchants();
      
      expect(merchants).toContainEqual(newMerchant);
      expect(merchants.length).toBe(initialCount + 1);
    });

    it('删除商家后，该商家下的知识条目也应被一并清除', () => {
      const merchant = window.MockStore.createMerchant('测试商家');
      window.MockStore.addMerchantKnowledge(merchant.id, {
        standardQ: '测试问题',
        answer: '测试答案'
      });
      
      expect(window.MockStore.getMerchantKnowledge(merchant.id).length).toBe(1);
      
      window.MockStore.deleteMerchant(merchant.id);
      
      const merchants = window.MockStore.getMerchants();
      expect(merchants.find(m => m.id === merchant.id)).toBeUndefined();
      expect(window.MockStore.getMerchantKnowledge(merchant.id)).toEqual([]);
    });

    it('更新商家名称后，列表中对应商家的名称应变更', () => {
      const merchant = window.MockStore.createMerchant('旧名称');
      window.MockStore.updateMerchant(merchant.id, '新名称');
      
      const updatedMerchant = window.MockStore.getMerchants().find(m => m.id === merchant.id);
      expect(updatedMerchant.name).toBe('新名称');
    });
  });

  describe('商家知识 CRUD', () => {
    let merchantId;

    beforeEach(() => {
      const merchant = window.MockStore.createMerchant('测试商家');
      merchantId = merchant.id;
    });

    it('向指定商家添加知识条目后，能正确查询到', () => {
      const knowledge = window.MockStore.addMerchantKnowledge(merchantId, {
        standardQ: '测试问题',
        similarQs: ['类似问题1', '类似问题2'],
        answer: '测试答案'
      });
      
      const knowledgeList = window.MockStore.getMerchantKnowledge(merchantId);
      expect(knowledgeList).toContainEqual(knowledge);
    });

    it('更新知识的标准问后，内容应正确变更', () => {
      const knowledge = window.MockStore.addMerchantKnowledge(merchantId, {
        standardQ: '旧问题',
        answer: '测试答案'
      });
      
      window.MockStore.updateMerchantKnowledge(merchantId, knowledge.id, {
        standardQ: '新问题'
      });
      
      const updatedKnowledge = window.MockStore.getMerchantKnowledge(merchantId)
        .find(k => k.id === knowledge.id);
      expect(updatedKnowledge.standardQ).toBe('新问题');
    });

    it('删除知识条目后，列表中不再包含该条目', () => {
      const knowledge = window.MockStore.addMerchantKnowledge(merchantId, {
        standardQ: '测试问题',
        answer: '测试答案'
      });
      
      window.MockStore.deleteMerchantKnowledge(merchantId, knowledge.id);
      
      const knowledgeList = window.MockStore.getMerchantKnowledge(merchantId);
      expect(knowledgeList.find(k => k.id === knowledge.id)).toBeUndefined();
    });
  });

  describe('黑名单机制', () => {
    it('添加商家到黑名单后，黑名单列表应包含该商家 ID', () => {
      const merchantId = 'TEST_MERCHANT';
      window.MockStore.addBlacklist(merchantId);
      
      const blacklist = window.MockStore.getBlacklist();
      expect(blacklist).toContain(merchantId);
    });

    it('重复添加同一商家不应产生重复记录', () => {
      const merchantId = 'TEST_MERCHANT';
      window.MockStore.addBlacklist(merchantId);
      window.MockStore.addBlacklist(merchantId);
      
      const blacklist = window.MockStore.getBlacklist();
      const count = blacklist.filter(id => id === merchantId).length;
      expect(count).toBe(1);
    });

    it('从黑名单移除商家后，列表中不再包含该商家 ID', () => {
      const merchantId = 'TEST_MERCHANT';
      window.MockStore.addBlacklist(merchantId);
      expect(window.MockStore.getBlacklist()).toContain(merchantId);
      
      window.MockStore.removeBlacklist(merchantId);
      expect(window.MockStore.getBlacklist()).not.toContain(merchantId);
    });
  });

  describe('商家集合管理', () => {
    it('创建商家集合时可关联多个商家 ID', () => {
      const merchantIds = ['M001', 'M002', 'M003'];
      const merchantSet = window.MockStore.createMerchantSet('测试集合', merchantIds);
      
      expect(merchantSet.merchantIds).toEqual(merchantIds);
      
      const savedSet = window.MockStore.getMerchantSets().find(s => s.id === merchantSet.id);
      expect(savedSet.merchantIds).toEqual(merchantIds);
    });

    it('删除商家集合后，该集合下的知识也应被清除', () => {
      const merchantSet = window.MockStore.createMerchantSet('测试集合', ['M001']);
      window.MockStore.addMerchantSetKnowledge(merchantSet.id, {
        standardQ: '测试问题',
        answer: '测试答案'
      });
      
      expect(window.MockStore.getMerchantSetKnowledge(merchantSet.id).length).toBe(1);
      
      window.MockStore.deleteMerchantSet(merchantSet.id);
      
      const sets = window.MockStore.getMerchantSets();
      expect(sets.find(s => s.id === merchantSet.id)).toBeUndefined();
      expect(window.MockStore.getMerchantSetKnowledge(merchantSet.id)).toEqual([]);
    });
  });
});
