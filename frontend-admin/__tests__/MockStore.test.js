// Mock localStorage 实现
class LocalStorageMock {
  constructor() {
    this.store = {};
  }

  getItem(key) {
    return this.store[key] || null;
  }

  setItem(key, value) {
    this.store[key] = String(value);
  }

  removeItem(key) {
    delete this.store[key];
  }

  clear() {
    this.store = {};
  }
}

// 模拟全局 window 对象
global.window = {
  localStorage: new LocalStorageMock()
};

// 加载 mock.js
require('../js/mock.js');

describe('MockStore 单元测试', () => {
  // 每个测试前清空 localStorage 和重置状态
  beforeEach(() => {
    window.localStorage.clear();
    // 重新加载 mock.js 以重置状态
    jest.resetModules();
    require('../js/mock.js');
  });

  describe('1. 商家管理', () => {
    it('创建商家后，商家列表应包含新商家', () => {
      const newMerchant = window.MockStore.createMerchant('测试商家');
      const merchants = window.MockStore.getMerchants();
      
      expect(merchants).toContainEqual(newMerchant);
      expect(merchants.find(m => m.id === newMerchant.id)).toBeDefined();
    });

    it('删除商家后，该商家下的知识条目也应被一并清除', () => {
      // 创建商家并添加知识
      const merchant = window.MockStore.createMerchant('测试商家');
      const knowledge = {
        standardQ: '测试问题',
        similarQs: ['测试相似问'],
        answer: '测试答案'
      };
      window.MockStore.addMerchantKnowledge(merchant.id, knowledge);
      
      // 验证知识存在
      let merchantKnowledge = window.MockStore.getMerchantKnowledge(merchant.id);
      expect(merchantKnowledge.length).toBe(1);
      
      // 删除商家
      window.MockStore.deleteMerchant(merchant.id);
      
      // 验证商家和知识都被删除
      const merchants = window.MockStore.getMerchants();
      merchantKnowledge = window.MockStore.getMerchantKnowledge(merchant.id);
      
      expect(merchants.find(m => m.id === merchant.id)).toBeUndefined();
      expect(merchantKnowledge).toEqual([]);
    });

    it('更新商家名称后，列表中对应商家的名称应变更', () => {
      const merchant = window.MockStore.createMerchant('测试商家');
      const newName = '更新后的商家名称';
      
      window.MockStore.updateMerchant(merchant.id, newName);
      const merchants = window.MockStore.getMerchants();
      const updatedMerchant = merchants.find(m => m.id === merchant.id);
      
      expect(updatedMerchant.name).toBe(newName);
    });
  });

  describe('2. 商家知识 CRUD', () => {
    let merchant;

    beforeEach(() => {
      merchant = window.MockStore.createMerchant('测试商家');
    });

    it('向指定商家添加知识条目后，能正确查询到', () => {
      const knowledge = {
        standardQ: '测试问题',
        similarQs: ['测试相似问'],
        answer: '测试答案'
      };
      
      const addedKnowledge = window.MockStore.addMerchantKnowledge(merchant.id, knowledge);
      const merchantKnowledge = window.MockStore.getMerchantKnowledge(merchant.id);
      
      expect(merchantKnowledge).toContainEqual(addedKnowledge);
    });

    it('更新知识的标准问后，内容应正确变更', () => {
      const knowledge = {
        standardQ: '测试问题',
        similarQs: ['测试相似问'],
        answer: '测试答案'
      };
      const addedKnowledge = window.MockStore.addMerchantKnowledge(merchant.id, knowledge);
      
      const updatedStandardQ = '更新后的测试问题';
      window.MockStore.updateMerchantKnowledge(merchant.id, addedKnowledge.id, { standardQ: updatedStandardQ });
      
      const merchantKnowledge = window.MockStore.getMerchantKnowledge(merchant.id);
      const updatedKnowledge = merchantKnowledge.find(k => k.id === addedKnowledge.id);
      
      expect(updatedKnowledge.standardQ).toBe(updatedStandardQ);
    });

    it('删除知识条目后，列表中不再包含该条目', () => {
      const knowledge = {
        standardQ: '测试问题',
        similarQs: ['测试相似问'],
        answer: '测试答案'
      };
      const addedKnowledge = window.MockStore.addMerchantKnowledge(merchant.id, knowledge);
      
      window.MockStore.deleteMerchantKnowledge(merchant.id, addedKnowledge.id);
      const merchantKnowledge = window.MockStore.getMerchantKnowledge(merchant.id);
      
      expect(merchantKnowledge.find(k => k.id === addedKnowledge.id)).toBeUndefined();
    });
  });

  describe('3. 黑名单机制', () => {
    it('添加商家到黑名单后，黑名单列表应包含该商家 ID', () => {
      const merchantId = 'M001';
      window.MockStore.addBlacklist(merchantId);
      
      const blacklist = window.MockStore.getBlacklist();
      expect(blacklist).toContain(merchantId);
    });

    it('重复添加同一商家不应产生重复记录', () => {
      const merchantId = 'M001';
      window.MockStore.addBlacklist(merchantId);
      window.MockStore.addBlacklist(merchantId);
      window.MockStore.addBlacklist(merchantId);
      
      const blacklist = window.MockStore.getBlacklist();
      const count = blacklist.filter(id => id === merchantId).length;
      
      expect(count).toBe(1);
    });

    it('从黑名单移除商家后，列表中不再包含该商家 ID', () => {
      const merchantId = 'M001';
      window.MockStore.addBlacklist(merchantId);
      
      window.MockStore.removeBlacklist(merchantId);
      const blacklist = window.MockStore.getBlacklist();
      
      expect(blacklist).not.toContain(merchantId);
    });
  });

  describe('4. 商家集合管理', () => {
    it('创建商家集合时可关联多个商家 ID', () => {
      const merchant1 = window.MockStore.createMerchant('商家1');
      const merchant2 = window.MockStore.createMerchant('商家2');
      
      const merchantSet = window.MockStore.createMerchantSet('测试集合', [merchant1.id, merchant2.id]);
      
      expect(merchantSet.merchantIds).toContain(merchant1.id);
      expect(merchantSet.merchantIds).toContain(merchant2.id);
    });

    it('删除商家集合后，该集合下的知识也应被清除', () => {
      // 创建商家集合并添加知识
      const merchantSet = window.MockStore.createMerchantSet('测试集合', []);
      const knowledge = {
        standardQ: '集合测试问题',
        similarQs: ['集合测试相似问'],
        answer: '集合测试答案'
      };
      window.MockStore.addMerchantSetKnowledge(merchantSet.id, knowledge);
      
      // 验证知识存在
      let setKnowledge = window.MockStore.getMerchantSetKnowledge(merchantSet.id);
      expect(setKnowledge.length).toBe(1);
      
      // 删除商家集合
      window.MockStore.deleteMerchantSet(merchantSet.id);
      
      // 验证集合和知识都被删除
      const merchantSets = window.MockStore.getMerchantSets();
      setKnowledge = window.MockStore.getMerchantSetKnowledge(merchantSet.id);
      
      expect(merchantSets.find(s => s.id === merchantSet.id)).toBeUndefined();
      expect(setKnowledge).toEqual([]);
    });
  });
});
