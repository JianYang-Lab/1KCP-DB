<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { message } from 'ant-design-vue'
import { EnvironmentOutlined, MailOutlined, PhoneOutlined } from '@ant-design/icons-vue'
import Copy2Clipboard from 'copy-to-clipboard'
import { useThemeStore } from '@/stores'

const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

function copyEmail() {
  Copy2Clipboard('jian.yang@westlake.edu.cn')
  message.success('Email copied')
}
</script>

<template>
  <footer class="site-footer">
    <div class="footer-container">
      <div class="footer-main">
        <!-- Brand column -->
        <div class="footer-brand">
          <RouterLink to="/home" class="brand-lockup">
            <img
              src="/images/logo.svg"
              alt="1KCP logo"
              class="brand-logo"
              :class="{ 'brightness-0 invert': isDark }"
            >
            <span class="footer-title">1KCP Portal</span>
          </RouterLink>
          <p class="footer-tagline">
            1000 Chinese Pangenome Project — an integrated pangenome resource for studying complex genetic variation, gene expression, and human traits.
          </p>
        </div>

        <!-- Navigation column -->
        <div class="footer-col">
          <div class="footer-heading">
            Resources
          </div>
          <nav class="footer-nav" aria-label="Footer navigation">
            <RouterLink to="/variants">
              Variants
            </RouterLink>
            <RouterLink to="/task">
              Imputation
            </RouterLink>
            <RouterLink to="/eqtls">
              eQTL
            </RouterLink>
            <RouterLink to="/download">
              Download
            </RouterLink>
            <RouterLink to="/about">
              About
            </RouterLink>
          </nav>
        </div>

        <!-- Contact column -->
        <div class="footer-col">
          <div class="footer-heading">
            Get in touch
          </div>
          <ul class="footer-contact">
            <li>
              <PhoneOutlined class="contact-icon" />
              <span>(480) 555-0103</span>
            </li>
            <li>
              <EnvironmentOutlined class="contact-icon mt-1" />
              <span>No. 600, Dunyu Road, Xihu District,<br>Hangzhou, Zhejiang Province</span>
            </li>
            <li>
              <button type="button" class="contact-copy" @click="copyEmail">
                <MailOutlined class="contact-icon" />
                <span>jian.yang@westlake.edu.cn</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span class="footer-copyright">
          Copyright © 2026 YangLab. All Rights Reserved.
        </span>
        <span class="footer-copyright">
          Westlake University · Hangzhou, China
        </span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  background: var(--footer-bg);
  border-top: 1px solid var(--border-subtle);
  padding: 56px clamp(24px, 6vw, 88px) 32px;
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

.footer-container {
  max-width: 1180px;
  margin: 0 auto;
}

.footer-main {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.7fr) minmax(0, 1.15fr);
  gap: clamp(32px, 5vw, 64px);
  padding-bottom: 44px;
}

.brand-lockup {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}

.brand-logo {
  width: 28px;
  height: 28px;
  transition: filter 0.25s ease;
}

.footer-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-heading);
}

.footer-tagline {
  margin: 14px 0 0;
  max-width: 340px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--text-muted);
}

.footer-heading {
  font-family: Poppins, Arial, sans-serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-heading);
  margin-bottom: 16px;
}

.footer-nav {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.footer-nav a,
.footer-nav a:visited {
  font-size: 14px;
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.2s ease;
}

.footer-nav a:hover {
  color: var(--text-heading);
}

.footer-contact {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-muted);
}

.footer-contact li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.contact-icon {
  font-size: 14px;
  color: var(--text-muted);
  flex-shrink: 0;
  margin-top: 4px;
}

.contact-copy {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 0;
  background: none;
  border: none;
  cursor: pointer;
  font: inherit;
  color: var(--text-muted);
  transition: color 0.2s ease;
}

.contact-copy .contact-icon {
  margin-top: 0;
  transition: color 0.2s ease;
}

.contact-copy:hover,
.contact-copy:hover .contact-icon {
  color: var(--text-heading);
}

.footer-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-top: 24px;
  border-top: 1px solid var(--border-subtle);
}

.footer-copyright {
  font-size: 13px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .footer-main {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .footer-bottom {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
