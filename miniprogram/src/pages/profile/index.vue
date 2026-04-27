<template>
  <view class="profile-page">
    <view class="form-card card">
      <!-- 头像 -->
      <view class="form-item">
        <text class="form-label">头像</text>
        <view class="avatar-wrapper" @click="chooseAvatar">
          <image v-if="formData.avatar" :src="formData.avatar" class="avatar-img" mode="aspectFill"></image>
          <view v-else class="avatar-placeholder">
            <text class="placeholder-text">点击上传</text>
          </view>
        </view>
      </view>

      <!-- 姓名 -->
      <view class="form-item">
        <text class="form-label">姓名</text>
        <input
          v-model="formData.name"
          class="form-input"
          type="text"
          placeholder="请输入姓名"
        />
      </view>

      <!-- 手机号 -->
      <view class="form-item">
        <text class="form-label">手机号</text>
        <input
          v-model="formData.phone"
          class="form-input"
          type="number"
          placeholder="请输入手机号"
        />
      </view>

      <!-- 技能标签 -->
      <view class="form-item">
        <text class="form-label">技能标签</text>
        <view class="tags-wrapper">
          <view
            v-for="(tag, index) in skillTags"
            :key="index"
            class="tag-item"
          >
            {{ tag }}
            <text class="tag-close" @click="removeTag(index)">×</text>
          </view>
          <input
            v-model="newTag"
            class="tag-input"
            type="text"
            placeholder="输入后回车添加"
            @confirm="addTag"
          />
        </view>
        <text class="tips">多个技能标签，输入后按回车添加</text>
      </view>

      <button class="submit-btn" @click="handleSubmit" :loading="submitting">保存修改</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'
import { updateMyProfile } from '@/api/engineer'

const userStore = useUserStore()
const userInfo = userStore.userInfo

const submitting = ref(false)
const skillTags = ref<string[]>([])
const newTag = ref('')

const formData = reactive({
  name: '',
  phone: '',
  avatar: '',
  skill_tags: ''
})

// 选择头像
function chooseAvatar() {
  uni.chooseMedia({
    count: 1,
    mediaType: ['image'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      const tempFilePath = res.tempFiles[0].tempFilePath
      formData.avatar = tempFilePath
      // TODO: 上传到服务器，这里需要后端支持上传，先保存在本地
      // 实际项目需要上传到OSS或服务器获取URL
      uni.showToast({ title: '头像保存功能需要服务器上传支持', icon: 'none' })
    }
  })
}

// 添加技能标签
function addTag() {
  const tag = newTag.value.trim()
  if (!tag) return
  if (!skillTags.value.includes(tag)) {
    skillTags.value.push(tag)
  }
  newTag.value = ''
  updateSkillTags()
}

// 删除技能标签
function removeTag(index: number) {
  skillTags.value.splice(index, 1)
  updateSkillTags()
}

// 更新技能标签字符串
function updateSkillTags() {
  formData.skill_tags = skillTags.value.join(',')
}

// 提交修改
async function handleSubmit() {
  if (!formData.name.trim()) {
    uni.showToast({ title: '请输入姓名', icon: 'none' })
    return
  }
  if (!formData.phone.trim()) {
    uni.showToast({ title: '请输入手机号', icon: 'none' })
    return
  }

  submitting.value = true
  try {
    await updateMyProfile({
      name: formData.name,
      phone: formData.phone,
      avatar: formData.avatar,
      skill_tags: formData.skill_tags
    })
    // 更新本地store
    userStore.updateUserInfo({
      name: formData.name,
      phone: formData.phone,
      avatar: formData.avatar,
      skill_tags: formData.skill_tags
    })
    uni.showToast({ title: '修改成功', icon: 'success' })
    uni.navigateBack()
  } catch (error: any) {
    uni.showToast({ title: error.message || '修改失败', icon: 'none' })
  } finally {
    submitting.value = false
  }
}

onLoad(() => {
  // 初始化表单
  if (userInfo.value) {
    formData.name = userInfo.value.name || ''
    formData.phone = userInfo.value.phone || ''
    formData.avatar = userInfo.value.avatar || ''
    formData.skill_tags = userInfo.value.skill_tags || ''
    // 解析技能标签
    if (formData.skill_tags) {
      skillTags.value = formData.skill_tags.split(',').filter(t => t.trim())
    }
  }
})
</script>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 12px;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.form-item {
  margin-bottom: 24px;

  .form-label {
    display: block;
    font-size: 14px;
    color: #333;
    margin-bottom: 10px;
  }

  .form-input {
    width: 100%;
    height: 44px;
    padding: 0 12px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    font-size: 14px;
    background: #fafafa;
    box-sizing: border-box;
  }

  .tips {
    font-size: 12px;
    color: #999;
    margin-top: 8px;
  }
}

.avatar-wrapper {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  border: 2px dashed #ddd;
  background: #fafafa;

  .avatar-img {
    width: 100%;
    height: 100%;
  }

  .avatar-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;

    .placeholder-text {
      font-size: 12px;
      color: #999;
    }
  }
}

.tags-wrapper {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  background: #fafafa;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.tag-item {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  background: #e8f3ff;
  border-radius: 6px;
  font-size: 13px;
  color: #409EFF;

  .tag-close {
    margin-left: 6px;
    font-size: 16px;
    line-height: 1;
    cursor: pointer;
  }
}

.tag-input {
  flex: 1;
  min-width: 100px;
  height: 32px;
  border: none;
  background: transparent;
  font-size: 13px;
}

.submit-btn {
  width: 100%;
  height: 44px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  margin-top: 12px;
}
</style>
