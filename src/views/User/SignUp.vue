<script setup lang="ts">
import { reactive, ref, toRaw } from 'vue'
import type { Rule } from 'ant-design-vue/es/form'
import { Button, Form, Input, Modal } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import PangenomeField from '../Home/PangenomeField.vue'
import { useUserStore } from '@/stores'
import { HttpError } from '@/types/error'

const userStore = useUserStore()
const router = useRouter()
const loading = ref(false)
const [modal, contextHolder] = Modal.useModal()

const confirm = function () {
  return new Promise((resolve) => {
    modal.success({
      title: 'Sign up successfully',
      content: 'A verification email has been sent to your inbox. Please check your email and follow the instructions to activate your account.',
      afterClose: () => {
        resolve(true)
      },
    })
  })
}

const modelRef = reactive({
  email: undefined,
  password: undefined,
  confirmPassword: undefined,
  name: undefined,
  company: undefined,
  // agree: true,
} as {
  email?: string
  password?: string
  confirmPassword?: string
  name?: string
  company?: string
  // agree: boolean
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
  }, {
    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[^]{8,}$/,
    message: 'Password must contain at least one uppercase letter, one lowercase letter and one number, and at least 8 characters',
  }],
  confirmPassword: [{
    required: true,
    message: 'Please confirm password',
  }, {
    validator: async (_rule: Rule, value: string) => {
      if (value && value !== modelRef.password)
        return Promise.reject(new Error('Password does not match'))
    },
  }],
  name: [{
    required: true,
    message: 'Please input your name',
  }],
  company: [{
    required: true,
    message: 'Please input your organization',
  }],
  // agree: [{
  //   validator: async (_rule: Rule, value: boolean) => {
  //     if (!value)
  //       return Promise.reject(new Error('Please read the terms and agree'))
  //   },
  // }],
})
const { resetFields, validate, validateInfos } = Form.useForm(modelRef, rulesRef)

function handleSubmit() {
  loading.value = true
  validate().then(async () => {
    const param = toRaw(modelRef)
    if (param.email && param.password && param.name) {
      await userStore.signUp({
        email: param.email,
        password: param.password,
        name: param.name,
        company: param.company,
      })
      await confirm()
      await router.push('/login/home')
    }
    loading.value = false
  }).catch((error) => {
    loading.value = false
    if (error instanceof HttpError)
      throw error
  })
}
</script>

<template>
  <div class="signup-page">
    <PangenomeField :progress="0.35" />
    <div class="signup-vignette" aria-hidden="true" />

    <div class="signup-card">
      <span class="signup-eyebrow">1KCP Account</span>
      <h2 class="signup-title">
        Create Account
      </h2>
      <!-- <p class="signup-subtitle">
        Register to run imputation jobs and access 1KCP research tools.
      </p> -->

      <Form
        name="sign-up"
        layout="vertical"
        auto-complete="off"
        class="mt-6"
      >
        <Form.Item label="Email" v-bind="validateInfos.email">
          <Input v-model:value="modelRef.email" placeholder="name@institution.edu" :maxlength="30" />
        </Form.Item>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
          <Form.Item label="Password" v-bind="validateInfos.password">
            <Input.Password v-model:value="modelRef.password" placeholder="Min. 8 chars" autocomplete="off" :maxlength="50" />
          </Form.Item>

          <Form.Item label="Confirm Password" v-bind="validateInfos.confirmPassword">
            <Input.Password v-model:value="modelRef.confirmPassword" placeholder="Repeat password" autocomplete="off" :maxlength="50" />
          </Form.Item>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
          <Form.Item label="Name" v-bind="validateInfos.name">
            <Input v-model:value="modelRef.name" placeholder="Your full name" :maxlength="20" />
          </Form.Item>

          <Form.Item label="Organization" v-bind="validateInfos.company">
            <Input v-model:value="modelRef.company" placeholder="University / Institute" :maxlength="30" />
          </Form.Item>
        </div>

        <div class="flex items-center gap-3 mt-4">
          <Button type="primary" :loading="loading" class="signup-submit-btn flex-1" @click="handleSubmit">
            Create Account
          </Button>
          <Button html-type="button" class="signup-reset-btn" @click="resetFields">
            Reset
          </Button>
        </div>

        <div class="signup-footer mt-6 pt-5 text-center text-sm">
          <span class="signup-muted">Already have an account?</span>
          <RouterLink to="/login/home" class="signup-link ml-2 font-medium">
            Sign in
          </RouterLink>
        </div>
      </Form>
    </div>
  </div>
  <contextHolder />
</template>

<style scoped>
.signup-page {
  position: relative;
  min-height: calc(100vh - 80px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

.signup-vignette {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: var(--auth-vignette);
}

.signup-card {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 540px;
  padding: clamp(28px, 4vw, 40px);
  border-radius: 20px;
  background: var(--bg-surface-glass);
  border: 1px solid var(--modal-border);
  backdrop-filter: blur(20px) saturate(140%);
  -webkit-backdrop-filter: blur(20px) saturate(140%);
  box-shadow: var(--modal-shadow);
}

.signup-eyebrow {
  font-family: Poppins, Arial, sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--accent);
}

.signup-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: 28px;
  font-weight: 600;
  color: var(--text-heading);
  margin: 0px 0 16px;
}

.signup-subtitle {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
}

.signup-footer {
  border-top: 1px solid var(--border-subtle);
}

.signup-muted {
  color: var(--text-muted);
}

.signup-link {
  color: var(--accent);
}

.signup-link:hover {
  color: var(--accent-hover);
}

.signup-submit-btn {
  height: 44px;
  border-radius: 999px !important;
  font-weight: 600;
}

.signup-reset-btn {
  height: 44px;
  border-radius: 999px !important;
  padding-inline: 20px;
}
</style>
