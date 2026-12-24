<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { ArrowRightOutlined } from '@ant-design/icons-vue'
import PangenomeField from './PangenomeField.vue'
import Footer from './Footer.vue'

const scrollContainer = ref<HTMLElement | null>(null)
const scrollProgress = ref(0)
const activeChapter = ref(0)

const chapters = [
  { id: 'chapter-hero', label: '01', name: '1KCP' },
  { id: 'chapter-scale', label: '02', name: '1KCP-DB' },
  { id: 'chapter-platform', label: '03', name: 'Variation' },
  { id: 'chapter-data', label: '04', name: 'Applications' },
]

function updateScroll() {
  const el = scrollContainer.value
  if (!el)
    return
  const maxScroll = Math.max(el.scrollHeight - window.innerHeight, 1)
  const raw = window.scrollY / maxScroll
  scrollProgress.value = Math.min(Math.max(raw, 0), 1)
  activeChapter.value = Math.min(
    chapters.length - 1,
    Math.floor(scrollProgress.value * chapters.length + 0.25),
  )
}

function jumpTo(id: string) {
  const target = document.getElementById(id)
  if (target)
    target.scrollIntoView({ behavior: 'smooth' })
}

onMounted(() => {
  updateScroll()
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', updateScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateScroll)
  window.removeEventListener('resize', updateScroll)
})
</script>

<template>
  <div ref="scrollContainer" class="home-3d">
    <!-- Full-screen interactive 3D WebGL pangenome particle field -->
    <PangenomeField :progress="scrollProgress" />

    <!-- Subtle radial vignette for editorial text legibility -->
    <div class="space-vignette" aria-hidden="true" />

    <!-- Minimal right-side chapter rail -->
    <nav class="chapter-rail" aria-label="Page sections">
      <button
        v-for="(item, idx) in chapters"
        :key="item.id"
        type="button"
        class="rail-item"
        :class="{ active: activeChapter === idx }"
        :aria-label="`Jump to ${item.name}`"
        @click="jumpTo(item.id)"
      >
        <span class="rail-num">{{ item.label }}</span>
        <span class="rail-line" />
      </button>
    </nav>

    <!-- Chapter 1: Opening Full-Screen Hero -->
    <section id="chapter-hero" class="chapter chapter-hero">
      <div class="chapter-inner hero-inner">
        <p class="eyebrow">
          1000 Chinese Pangenome Project
        </p>
        <h1 class="display-title">
          Advancing human genetics<br>through the large-scale pangenome
        </h1>
        <p class="lead-copy">
          1KCP-DB provides data and tools to study how genetic variation relates to gene expression, human traits, and disease.
        </p>
        <div class="action-row">
          <RouterLink to="/task" class="cta-primary">
            <span>Launch Imputation</span>
            <ArrowRightOutlined />
          </RouterLink>
          <RouterLink to="/variants" class="cta-ghost">
            Explore Database
          </RouterLink>
          <RouterLink to="/download?version=v2" class="cta-ghost">
            Download V1 / V2
          </RouterLink>
        </div>
      </div>

      <button type="button" class="scroll-cue" @click="jumpTo('chapter-scale')">
        <span>Scroll to fly through</span>
        <span class="scroll-hairline" />
      </button>
    </section>

    <!-- Chapter 2: 1KCP-DB Integrated Resource -->
    <section id="chapter-scale" class="chapter chapter-scale">
      <div class="chapter-inner">
        <div class="scale-header">
          <p class="eyebrow">
            02 / 1KCP-DB
          </p>
          <h2 class="section-heading">
            An integrated resource for studying complex genetic variation
          </h2>
        </div>

        <div class="resource-grid">
          <div class="resource-card">
            <span class="card-accent" aria-hidden="true" />
            <h3 class="resource-title">
              Assembly panel
            </h3>
            <p class="resource-detail">
              1,116 diploid assemblies (55 de novo, 1,061 pangenome-informed), averaging 2.98 Gb at QV 46.
            </p>
          </div>

          <div class="resource-card">
            <span class="card-accent" aria-hidden="true" />
            <h3 class="resource-title">
              Pangenome graph
            </h3>
            <p class="resource-detail">
              405.3 Mb of non-reference sequences, including 26.2 Mb of functional genic and regulatory elements.
            </p>
          </div>

          <div class="resource-card">
            <span class="card-accent" aria-hidden="true" />
            <h3 class="resource-title">
              Variant catalog
            </h3>
            <p class="resource-detail">
              35.4M small variants, 110,530 structural variants, 485,575 tandem repeats, 0.86M nested variants, and 2,617 HLA alleles across 36 genes.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Chapter 3: Open Left Editorial Stack (3D Helix Framed on Right) -->
    <section id="chapter-platform" class="chapter chapter-platform">
      <div class="chapter-inner">
        <div class="editorial-column">
          <p class="eyebrow">
            03 / Core Data
          </p>
          <h2 class="section-heading">
            Genetic variation and gene expression
          </h2>

          <div class="editorial-stack">
            <div class="editorial-item">
              <div class="editorial-item-head">
                <h3 class="editorial-title">
                  Variants
                </h3>
                <RouterLink to="/variants" class="open-link">
                  <span>Browse Variants</span>
                  <ArrowRightOutlined class="open-link-arrow" />
                </RouterLink>
              </div>
              <p class="editorial-desc">
                The 1KCP-DB catalogs allele frequencies and functional annotations with interactive pangenome graphs that reveal the structure of complex variants.
              </p>
            </div>

            <div class="editorial-item">
              <div class="editorial-item-head">
                <h3 class="editorial-title">
                  eQTLs
                </h3>
                <RouterLink to="/eqtls" class="open-link">
                  <span>Browse eQTLs</span>
                  <ArrowRightOutlined class="open-link-arrow" />
                </RouterLink>
              </div>
              <p class="editorial-desc">
                The 1KCP-DB catalogs eQTL summary statistics to show the complex variants associated with the expression of nearby genes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Chapter 4: Centered Capstone Two-Column Editorial Spread (Zero Cards) -->
    <section id="chapter-data" class="chapter chapter-data">
      <div class="chapter-inner apps-spread-wrap">
        <div class="apps-header">
          <p class="eyebrow">
            04 / Applications
          </p>
          <h2 class="section-heading">
            Applications in human genetics
          </h2>
        </div>

        <div class="apps-spread">
          <article class="app-column">
            <span class="app-kicker">GWAS · Reference Panel</span>
            <h3 class="app-title">
              Imputation
            </h3>
            <p class="app-desc">
              1KCP imputation reference panel extends genome-wide association studies to complex variants not directly measured by genotyping arrays.
            </p>
            <div class="app-footer">
              <RouterLink to="/task" class="open-link">
                <span>Launch Imputation</span>
                <ArrowRightOutlined class="open-link-arrow" />
              </RouterLink>
            </div>
          </article>

          <div class="apps-vertical-rule" aria-hidden="true" />

          <article class="app-column">
            <span class="app-kicker">Clinical · Rare Variants</span>
            <h3 class="app-title">
              Diagnosis
            </h3>
            <p class="app-desc">
              Population data from 1KCP help prioritize rare structural variants and tandem repeat expansion events for further evaluation in patients with suspected genetic disorders.
            </p>
            <div class="app-footer">
              <span class="coming-tag">
                <span class="coming-dot" aria-hidden="true" />
                Coming soon
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Footer anchored cleanly at the end of the journey -->
    <div class="footer-wrap">
      <Footer />
    </div>
  </div>
</template>

<style lang="less" scoped>
.home-3d {
  position: relative;
  color: var(--text-primary);
  font-family: Inter, Arial, sans-serif;
  background: var(--bg-base);
}

.space-vignette {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: var(--home-vignette);
}

/* Right-side minimal chapter rail */
.chapter-rail {
  position: fixed;
  right: clamp(16px, 3vw, 36px);
  top: 50%;
  transform: translateY(-50%);
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.rail-item {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px 0;
  color: var(--text-faint);
  transition: color 0.25s ease;

  &:hover,
  &.active {
    color: var(--text-heading);
  }

  .rail-num {
    font-family: Poppins, Arial, sans-serif;
    font-size: 11px;
    letter-spacing: 0.12em;
  }

  .rail-line {
    width: 16px;
    height: 1px;
    background: currentColor;
    transition: width 0.25s ease, background 0.25s ease;
  }

  &.active .rail-line {
    width: 34px;
    background: var(--accent);
  }
}

/* Chapters */
.chapter {
  position: relative;
  z-index: 10;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 96px clamp(24px, 6vw, 88px);
}

.chapter-inner {
  max-width: 1180px;
  width: 100%;
  margin: 0 auto;
}

.eyebrow {
  font-family: Poppins, Arial, sans-serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--accent);
  margin: 0 0 18px;
}

/* Chapter 1: Hero */
.chapter-hero {
  min-height: calc(100vh - 72px);
}

.hero-inner {
  max-width: 920px;
  margin: 0 auto;
  padding-bottom: 48px;
  text-align: center;
}

.display-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: clamp(34px, 4.8vw, 62px);
  font-weight: 600;
  line-height: 1.12;
  letter-spacing: -0.025em;
  color: var(--text-heading);
  margin: 0;
}

.lead-copy {
  max-width: 680px;
  margin: 22px auto 0;
  font-size: clamp(16px, 1.35vw, 19px);
  font-weight: 500;
  line-height: 1.65;
  color: var(--hero-lead-color);
}

.action-row {
  margin-top: 38px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
}

.cta-primary,
.cta-ghost {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 46px;
  padding: 0 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.01em;
  transition: all 0.25s ease;
}

.cta-primary {
  background: var(--cta-primary-bg);
  color: var(--cta-primary-text);
  box-shadow: var(--cta-primary-shadow);

  &:visited {
    color: var(--cta-primary-text);
  }

  &:hover {
    background: var(--cta-primary-hover-bg);
    color: var(--cta-primary-hover-text);
    transform: translateY(-2px);
    box-shadow: var(--cta-primary-hover-shadow);
  }
}

.cta-ghost {
  background: var(--cta-ghost-bg);
  border: 1px solid var(--cta-ghost-border);
  backdrop-filter: blur(12px);
  color: var(--cta-ghost-text);
  box-shadow: var(--cta-ghost-shadow);

  &:visited {
    color: var(--cta-ghost-text);
  }

  &:hover {
    background: var(--cta-ghost-hover-bg);
    border-color: var(--cta-ghost-hover-border);
    color: var(--cta-ghost-hover-text);
    transform: translateY(-2px);
  }
}

.scroll-cue {
  position: absolute;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-muted);
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  transition: color 0.2s ease;

  &:hover {
    color: var(--text-heading);
  }
}

.scroll-hairline {
  width: 1px;
  height: 36px;
  background: linear-gradient(to bottom, var(--accent), transparent);
  animation: scrollPulse 2s ease-in-out infinite;
}

@keyframes scrollPulse {
  0%, 100% {
    transform: scaleY(0.6);
    opacity: 0.4;
  }
  50% {
    transform: scaleY(1);
    opacity: 1;
  }
}

/* Chapter 2: Integrated Resource */
.scale-header,
.section-header {
  max-width: 760px;
  margin-bottom: 44px;
}

.section-heading {
  font-family: Poppins, Arial, sans-serif;
  font-size: clamp(28px, 3.4vw, 44px);
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.02em;
  color: var(--text-heading);
  margin: 0;
}

.resource-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 28px;
  border-top: 1px solid var(--border-color);
  padding-top: 28px;
}

.resource-card {
  display: flex;
  flex-direction: column;
  padding: 28px 26px;
  border-radius: 14px;
  background: var(--resource-bg);
  border: 1px solid var(--resource-border);
  backdrop-filter: blur(var(--resource-blur));
  -webkit-backdrop-filter: blur(var(--resource-blur));
  transition: background 0.25s ease, border-color 0.25s ease, transform 0.25s ease;

  &:hover {
    background: var(--resource-hover-bg);
    border-color: var(--accent-border);
    transform: translateY(-2px);
  }
}

.resource-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: clamp(20px, 1.8vw, 24px);
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--text-heading);
  margin: 0;
}

.resource-detail {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.75;
  color: var(--home-card-text);
}

.card-accent {
  width: 28px;
  height: 2px;
  border-radius: 999px;
  background: var(--accent);
  margin-bottom: 18px;
}

/* Chapter 3: Open Left Editorial Stack (3D Helix Framed on Right) */
.editorial-column {
  max-width: 540px;
}

.editorial-stack {
  margin-top: 36px;
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--border-color);
}

.editorial-item {
  padding: 28px 0;
  border-bottom: 1px solid var(--border-color);
}

.editorial-item-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}

.editorial-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: clamp(21px, 2vw, 25px);
  font-weight: 600;
  color: var(--text-heading);
  margin: 0;
}

.editorial-desc {
  margin: 0;
  font-size: 15px;
  line-height: 1.75;
  color: var(--home-card-text);
}

.open-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-heading);
  border-bottom: 1px solid var(--border-strong);
  padding-bottom: 3px;
  white-space: nowrap;
  transition: color 0.2s ease, border-color 0.2s ease;

  &:visited {
    color: var(--text-heading);
  }

  &:hover {
    color: var(--accent);
    border-color: var(--accent);

    .open-link-arrow {
      transform: translateX(4px);
    }
  }
}

.open-link-arrow {
  transition: transform 0.2s ease;
}

/* Chapter 4: Centered Capstone Two-Column Editorial Spread (Zero Cards) */
.apps-spread-wrap {
  max-width: 1080px;
}

.apps-header {
  text-align: center;
  max-width: 680px;
  margin: 0 auto 60px;
}

.apps-spread {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 1px minmax(0, 1fr);
  gap: clamp(32px, 5vw, 68px);
  align-items: stretch;
}

.apps-vertical-rule {
  width: 1px;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    var(--border-strong) 18%,
    var(--border-strong) 82%,
    transparent 100%
  );
}

.app-column {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 12px 16px;
}

.app-kicker {
  font-family: Poppins, Arial, sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 14px;
}

.app-title {
  font-family: Poppins, Arial, sans-serif;
  font-size: clamp(26px, 2.6vw, 34px);
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--text-heading);
  margin: 0 0 16px;
}

.app-desc {
  margin: 0;
  max-width: 420px;
  font-size: 15px;
  line-height: 1.8;
  color: var(--home-card-text);
  flex: 1;
}

.app-footer {
  margin-top: 28px;
  padding-top: 20px;
  width: 100%;
  max-width: 360px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
}

.coming-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.coming-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--accent);
  opacity: 0.75;
}

.footer-wrap {
  position: relative;
  z-index: 10;
  background: var(--bg-base);
  border-top: 1px solid var(--border-subtle);
}

/* Responsive */
@media (max-width: 1024px) {
  .resource-grid {
    grid-template-columns: 1fr;
  }

  .apps-header {
    text-align: left;
    margin: 0 0 40px;
  }

  .apps-spread {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .apps-vertical-rule {
    width: 100%;
    height: 1px;
    background: linear-gradient(
      to right,
      var(--border-strong) 0%,
      var(--border-strong) 75%,
      transparent 100%
    );
  }

  .chapter-rail {
    display: none;
  }
}
</style>
