<script setup lang="ts">
import { nextTick, reactive, ref, toRaw, watch } from 'vue'
import { Button, Form, Input, Modal, message } from 'ant-design-vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useUserStore, useViewNavStore } from '@/stores'
import { HttpError } from '@/types/error'

const userStore = useUserStore()
const { lastEmail } = storeToRefs(userStore)
const viewNavStore = useViewNavStore()
const { showLogin, requireAuthPage } = storeToRefs(viewNavStore)
const router = useRouter()
const route = useRoute()
const to = route.params.to as string

const loading = ref(false)
const inputPasswordRef = ref<HTMLElement>()
const inputEmailRef = ref<HTMLElement>()

const modelRef = reactive({
  email: lastEmail.value,
  password: undefined,
})
const rulesRef = reactive({
  email: [{
    required: true,
    message: 'Please input email',
  }, {
    type: 'email',
    message: 'Please input valid email',
  }],
  password: [{
    required: true,
    message: 'Please input password',
  }],
})
const { resetFields, validate, validateInfos } = Form.useForm(modelRef, rulesRef)
const isFormValid = ref(false)

async function validateForm() {
  try {
    await validate()
    isFormValid.value = true
  }
  catch {
    isFormValid.value = false
  }
}

async function handleInputChange() {
  try {
    await validateForm() // 验证表单
  }
  catch {
    // 校验失败时不会改变按钮状态
  }
}

function handleCancel() {
  resetFields()
  router.back()
  showLogin.value = false
  if (requireAuthPage.value)
    router.push('/')
}

async function handleReset() {
  showLogin.value = false
  await router.push('/reset')
}

async function handleSignUp() {
  showLogin.value = false
  await router.push('/signup')
}

async function handleSubmit() {
  await validate().then(async () => {
    loading.value = true
    const param = toRaw(modelRef)
    if (param.email && param.password) {
      await userStore.signIn(param.email, param.password)
      showLogin.value = false
      // 等待 Vue 响应式系统更新后执行跳转
      await nextTick(async () => {
        await userStore.getProfile()
        if (to) {
          router.push(`/${to}`)
        }
        else {
          await router.push('/task')
          await message.success('Login success')
        }
      })
    }
  }).catch((error) => {
    loading.value = false
    if (error instanceof HttpError)
      throw error
  })
}

function handleUserEnter() {
  inputPasswordRef.value?.focus()
}

watch(showLogin, (value) => {
  if (value) {
    nextTick(() => {
      if (lastEmail)
        inputPasswordRef.value?.focus()
      else
        inputEmailRef.value?.focus()
    })
  }
}, {
  immediate: true,
  flush: 'post',
})
</script>

<template>
  <Modal
    :open="true"
    ok-text="Submit"
    cancel-text="Cancel"
    :centered="true"
    :mask-closable="false"
    :mask="false"
    :footer="null"
    @cancel="handleCancel"
  >
    <template #title>
      <div class="login-header">
        <span class="login-eyebrow">1KCP Portal</span>
        <h2 class="login-title">
          Sign In
        </h2>
      </div>
    </template>

    <div class="mt-6 flex flex-col justify-between h-full">
      <Form layout="vertical" :hide-required-mark="true">
        <Form.Item v-bind="validateInfos.email">
          <template #label>
            <span class="login-label text-sm">Email</span>
          </template>
          <Input
            ref="inputEmailRef"
            v-model:value="modelRef.email"
            placeholder="name@institution.edu" allow-clear
            @change="handleInputChange"
            @press-enter="handleUserEnter"
          />
        </Form.Item>
        <Form.Item v-bind="validateInfos.password">
          <template #label>
            <span class="login-label text-sm">Password</span>
          </template>
          <Input.Password
            ref="inputPasswordRef"
            v-model:value="modelRef.password"
            placeholder="Enter your password"
            @change="handleInputChange"
            @press-enter="handleSubmit"
          />
        </Form.Item>
        <div class="flex justify-end -mt-2 mb-6">
          <a href="#" class="login-link text-xs transition-colors" @click.prevent="handleReset">
            Forgot password?
          </a>
        </div>
        <Button
          type="primary"
          :loading="loading"
          class="login-submit-btn"
          @click="handleSubmit"
        >
          Log In
        </Button>
        <div class="login-footer mt-8 pt-5 text-center text-sm">
          <span class="login-muted">Don’t have an account?</span>
          <a href="#" class="login-link ml-2 font-medium transition-colors" @click.prevent="handleSignUp">
            Sign up
          </a>
        </div>
      </Form>
    </div>
  </Modal>
</template>

<style>
.ant-modal-content input:-webkit-autofill,
.ant-modal-content input:-webkit-autofill:hover,
.ant-modal-content input:-webkit-autofill:focus {
  -webkit-box-shadow: 0 0 0 1000px var(--autofill-bg) inset !important;
  -webkit-text-fill-color: var(--autofill-text) !important;
  caret-color: var(--autofill-text);
  transition: background-color 5000s ease-in-out 0s;
}
</style>

<style scoped>
.login-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.login-eyebrow {
  font-family: Poppins, Arial, sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--accent);
}

.login-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: 26px;
  font-weight: 600;
  color: var(--text-heading);
  margin: 0;
}

.login-label {
  color: var(--text-secondary);
}

.login-muted {
  color: var(--text-muted);
}

.login-link {
  color: var(--accent);
}

.login-link:hover {
  color: var(--accent-hover);
}

.login-footer {
  border-top: 1px solid var(--border-subtle);
}

.login-submit-btn {
  width: 100%;
  height: 44px;
  border: none !important;
  border-radius: 999px !important;
  font-weight: 600;
  font-size: 15px;
  color: #ffffff !important;
  background: var(--btn-primary-bg) !important;
  box-shadow: var(--btn-primary-shadow);
  transition: all 0.25s ease !important;
}

.login-submit-btn:hover,
.login-submit-btn:focus {
  background: var(--btn-primary-hover-bg) !important;
  color: #ffffff !important;
  transform: translateY(-1px);
  box-shadow: var(--btn-primary-hover-shadow);
}
</style>
