(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* 1. Theme Toggle (default warm paper light, persists choice) */
  function initThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const syncLabel = () => {
      const dark = document.documentElement.classList.contains('dark');
      btn.setAttribute('aria-pressed', String(dark));
      const lbl = btn.querySelector('.theme-label');
      if (lbl) lbl.textContent = dark ? 'Light' : 'Dark';
    };
    syncLabel();
    btn.addEventListener('click', () => {
      const dark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('cxli-theme', dark ? 'dark' : 'light'); } catch (_) {}
      syncLabel();
      const iframe = document.getElementById('blogs-iframe');
      try {
        iframe?.contentDocument?.documentElement?.classList.toggle('dark', dark);
      } catch (_) {}
    });
  }

  /* 2. Sticky Nav Glide Pill + Scroll Progress + Reading Dock */
  function initNavAndScroll() {
    const nav = document.querySelector('.nvs');
    const glide = nav ? nav.querySelector('.nav-glide') : null;
    const navLinks = nav ? Array.from(nav.querySelectorAll('a[data-section]')) : [];
    const tocLinks = Array.from(document.querySelectorAll('.page-toc a[data-toc]'));
    const progressWrap = document.querySelector('.scroll-progress');
    const progressBar = progressWrap ? progressWrap.querySelector('i') : null;
    const dock = document.getElementById('reading-dock');
    const dockSec = dock ? dock.querySelector('.reading-dock-sec') : null;

    const sections = navLinks
      .map(link => {
        const id = link.dataset.section;
        const el = document.getElementById(id);
        return el ? { id, link, el, title: link.textContent.trim() } : null;
      })
      .filter(Boolean);

    let activeLink = navLinks[0] || null;

    const moveGlide = (target, instant = false) => {
      if (!nav || !glide || !target) return;
      const navRect = nav.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const left = rect.left - navRect.left + nav.scrollLeft;
      if (instant) glide.style.transition = 'none';
      glide.style.width = `${rect.width}px`;
      glide.style.transform = `translateX(${left}px)`;
      glide.style.opacity = '1';
      nav.classList.add('has-glide');
      if (instant) {
        glide.getBoundingClientRect();
        glide.style.transition = '';
      }
    };

    const setActive = (link, instant = false) => {
      if (!link) return;
      activeLink = link;
      const activeSec = link.dataset.section;
      navLinks.forEach(a => {
        if (a === link) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      tocLinks.forEach(a => {
        a.classList.toggle('is-on', a.dataset.toc === activeSec);
      });
      moveGlide(link, instant);
    };

    if (activeLink) {
      requestAnimationFrame(() => setActive(activeLink, true));
    }

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, y / maxScroll));

        if (progressWrap && progressBar) {
          progressWrap.classList.toggle('is-active', y > 24);
          progressBar.style.transform = `scaleX(${ratio})`;
        }

        const anchorY = y + 140;
        let current = sections[0];
        for (const s of sections) {
          if (s.el.offsetTop <= anchorY) current = s;
        }
        if (y + window.innerHeight >= document.documentElement.scrollHeight - 40 && sections.length) {
          current = sections[sections.length - 1];
        }
        if (current && current.link !== activeLink) {
          setActive(current.link);
        }
        if (dock && dockSec && current) {
          dock.classList.toggle('is-visible', y > 380);
          dockSec.textContent = current.title;
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      if (activeLink) moveGlide(activeLink, true);
    });
    onScroll();

    if (dock) {
      dock.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      });
    }
  }

  /* 3. Pointer-Tracking Warm Paper Spotlight + Portrait Subtle 3D Tilt */
  function initSpotlights() {
    if (reducedMotion.matches) return;
    document.querySelectorAll('.hy-spot').forEach(el => {
      el.addEventListener('pointermove', e => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        el.style.setProperty('--my', `${e.clientY - rect.top}px`);
      }, { passive: true });
    });

    // Stagger index for Hero social pills & work tiles
    document.querySelectorAll('.hero-card .social-bar .social-pill').forEach((el, i) => {
      el.style.setProperty('--i', String(i));
    });
    document.querySelectorAll('.work-card').forEach(card => {
      card.querySelectorAll('.visual-tile').forEach((tile, i) => {
        tile.style.setProperty('--ti', String(i));
      });
    });

    // Subtle tactile 3D tilt on hero portrait
    const portrait = document.querySelector('.hero-portrait-wrap');
    if (portrait && window.matchMedia('(pointer: fine)').matches) {
      portrait.addEventListener('pointermove', e => {
        const r = portrait.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        portrait.style.setProperty('--ry', `${(px * 6.5).toFixed(2)}deg`);
        portrait.style.setProperty('--rx', `${(-py * 6.5).toFixed(2)}deg`);
      }, { passive: true });
      portrait.addEventListener('pointerleave', () => {
        portrait.style.setProperty('--ry', '0deg');
        portrait.style.setProperty('--rx', '0deg');
      });
    }
  }

  /* 4. Choreographed In-Viewport Scroll Reveal (Visible motion + fast-jump safe) */
  function initScrollReveal() {
    const modules = Array.from(document.querySelectorAll('.module'));
    const headings = Array.from(document.querySelectorAll('.module-heading'));
    const cards = Array.from(document.querySelectorAll('[data-reveal]'));
    const targets = [...headings, ...cards];

    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      modules.forEach(m => m.classList.add('is-seen'));
      return;
    }

    const reveal = el => {
      if (!el.classList.contains('hy-reveal-wait')) return;
      el.classList.remove('hy-reveal-wait');
      el.classList.add('hy-reveal-in');
    };

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -42px 0px', threshold: 0.04 });

    const modIo = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-seen');
        modIo.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0.01 });

    modules.forEach(m => {
      if (m.getBoundingClientRect().top < window.innerHeight * 0.92) m.classList.add('is-seen');
      else modIo.observe(m);
    });

    targets.forEach((el, idx) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) return;
      el.style.setProperty('--hy-delay', `${Math.min(idx % 3, 2) * 55}ms`);
      el.classList.add('hy-reveal-wait');
      io.observe(el);
    });

    // Safety net when user jumps quickly to bottom / anchor
    const flushVisible = () => {
      targets.forEach(el => {
        if (!el.classList.contains('hy-reveal-wait')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight - 24) {
          reveal(el);
          io.unobserve(el);
        }
      });
      modules.forEach(m => {
        if (!m.classList.contains('is-seen') && m.getBoundingClientRect().top < window.innerHeight - 24) {
          m.classList.add('is-seen');
          modIo.unobserve(m);
        }
      });
    };
    window.addEventListener('scroll', flushVisible, { passive: true });
    window.addEventListener('hashchange', () => setTimeout(flushVisible, 80));
  }

  /* 5. Showreel Preview Videos (Native Autoplay + Reliable Resume, Never Hidden) */
  function initReelVideos() {
    const videos = Array.from(document.querySelectorAll('.reel-video'));
    if (!videos.length) return;

    const visibleSet = new Set(videos);
    const safePlay = v => {
      if (document.hidden) return;
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      if (v.paused) {
        v.play().catch(() => {});
      }
    };

    videos.forEach(v => {
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.autoplay = true;
      v.loop = true;

      const tryPlay = () => {
        if (visibleSet.has(v)) safePlay(v);
      };
      v.addEventListener('loadeddata', tryPlay);
      v.addEventListener('canplay', tryPlay);
      v.addEventListener('canplaythrough', tryPlay);
      v.addEventListener('error', () => {
        v.closest('.reel-card, .visual-tile')?.classList.add('has-error');
      });

      safePlay(v);
    });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const v = entry.target;
          if (entry.isIntersecting) {
            visibleSet.add(v);
            safePlay(v);
          } else {
            visibleSet.delete(v);
            if (v.readyState >= 2 && !v.paused) v.pause();
          }
        });
      }, { rootMargin: '400px 0px 400px 0px', threshold: 0.01 });
      videos.forEach(v => io.observe(v));
    }

    // Fallback unlock if browser autoplay policy deferred initial play until first scroll/pointer
    const resumeVisible = () => {
      videos.forEach(v => {
        if (visibleSet.has(v) && v.paused) safePlay(v);
      });
    };
    window.addEventListener('scroll', resumeVisible, { passive: true, once: true });
    window.addEventListener('pointerdown', resumeVisible, { passive: true, once: true });
    window.addEventListener('touchstart', resumeVisible, { passive: true, once: true });

    document.addEventListener('visibilitychange', () => {
      videos.forEach(v => {
        if (document.hidden) v.pause();
        else if (visibleSet.has(v)) safePlay(v);
      });
    });
  }

  /* 6. Video Lightbox Modal */
  function initLightbox() {
    const modal = document.getElementById('video-lightbox');
    if (!modal) return;
    const videoEl = modal.querySelector('video');
    const titleEl = modal.querySelector('.lightbox-title');
    const subEl = modal.querySelector('.lightbox-sub');
    const projLink = modal.querySelector('.lightbox-project-link');
    const closeBtn = modal.querySelector('.lightbox-close');
    let fallbackSrc = '';
    let lastTrigger = null;

    const close = () => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (videoEl) {
        videoEl.pause();
        videoEl.removeAttribute('src');
        videoEl.load();
      }
      if (lastTrigger) lastTrigger.focus();
    };

    const open = trigger => {
      lastTrigger = trigger;
      const src = trigger.dataset.videoHd || trigger.dataset.videoSrc;
      fallbackSrc = trigger.dataset.videoFallback || '';
      const poster = trigger.dataset.videoPoster || '';
      const title = trigger.dataset.videoTitle || '';
      const sub = trigger.dataset.videoSub || '';
      const href = trigger.dataset.videoProject || '';

      if (titleEl) titleEl.textContent = title;
      if (subEl) subEl.textContent = sub;
      if (projLink) {
        if (href) {
          projLink.href = href;
          projLink.hidden = false;
        } else {
          projLink.hidden = true;
        }
      }
      if (videoEl && src) {
        videoEl.poster = poster;
        videoEl.src = src;
        videoEl.currentTime = 0;
        videoEl.play().catch(() => {});
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    };

    if (videoEl) {
      videoEl.addEventListener('error', () => {
        if (fallbackSrc && videoEl.src !== new URL(fallbackSrc, location.href).href) {
          const next = fallbackSrc;
          fallbackSrc = '';
          videoEl.src = next;
          videoEl.play().catch(() => {});
        }
      });
    }

    document.querySelectorAll('[data-video-trigger]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        open(btn);
      });
    });

    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', e => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });
  }

  /* 7. Publications Interactive Filtering (Core 15 default + All 36 + Topics) */
  function initPubFilters() {
    const filterBtns = Array.from(document.querySelectorAll('.filter-pill[data-filter]'));
    const items = Array.from(document.querySelectorAll('.pub-item'));
    const expandBtn = document.getElementById('pub-expand-btn');
    if (!filterBtns.length || !items.length) return;

    const matchesFilter = (item, filter) => {
      if (filter === 'all') return true;
      if (filter === 'core') return item.dataset.core === 'true';
      if (filter === 'first') return item.dataset.first === 'true';
      const cats = (item.dataset.cat || '').split(/\s+/);
      return cats.includes(filter);
    };

    // Populate live counts on each pill
    filterBtns.forEach(btn => {
      const countEl = btn.querySelector('.count');
      if (!countEl) return;
      const n = items.filter(it => matchesFilter(it, btn.dataset.filter)).length;
      countEl.textContent = String(n);
    });

    const totalCount = items.length;
    const coreCount = items.filter(it => it.dataset.core === 'true').length;

    const applyFilter = (filter, animate = true) => {
      filterBtns.forEach(b => {
        const on = b.dataset.filter === filter;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      let visIdx = 0;
      items.forEach(item => {
        const show = matchesFilter(item, filter);
        item.classList.toggle('is-hidden', !show);
        item.classList.remove('is-stagger-in');
        if (show && animate && !reducedMotion.matches) {
          item.style.setProperty('--pi', String(Math.min(visIdx, 14)));
          void item.offsetWidth;
          item.classList.add('is-stagger-in');
          visIdx++;
        }
      });
      if (expandBtn) {
        if (filter === 'core') {
          expandBtn.hidden = false;
          expandBtn.dataset.next = 'all';
          expandBtn.textContent = `Show all ${totalCount} publications (+${totalCount - coreCount} more)`;
        } else if (filter === 'all') {
          expandBtn.hidden = false;
          expandBtn.dataset.next = 'core';
          expandBtn.textContent = `Collapse to Core ${coreCount}`;
        } else {
          expandBtn.hidden = false;
          expandBtn.dataset.next = 'all';
          expandBtn.textContent = `Show all ${totalCount} publications`;
        }
      }
    };

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter, true));
    });

    expandBtn?.addEventListener('click', () => {
      const next = expandBtn.dataset.next || 'all';
      applyFilter(next, true);
      if (next === 'core') {
        document.getElementById('publications')?.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      }
    });

    applyFilter('core', false);
  }

  /* 8. Writing Expand Toggle & Blogs Archive Category + Pinned Filter */
  function initWritingControls() {
    const expandBtn = document.getElementById('writing-expand-btn');
    const cards = Array.from(document.querySelectorAll('.writing-card'));
    const blogFilters = Array.from(document.querySelectorAll('.filter-pill[data-blog-filter]'));

    if (blogFilters.length && cards.length) {
      const match = (card, f) => {
        if (f === 'all') return true;
        if (f === 'pinned') return card.dataset.pinned === 'true';
        return (card.dataset.blogCat || '').split(/\s+/).includes(f);
      };
      const pinnedCount = cards.filter(c => c.dataset.pinned === 'true').length;

      blogFilters.forEach(btn => {
        const c = btn.querySelector('.count');
        if (c) c.textContent = String(cards.filter(card => match(card, btn.dataset.blogFilter)).length);
      });

      const apply = f => {
        blogFilters.forEach(b => {
          const on = b.dataset.blogFilter === f;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        cards.forEach(card => {
          card.classList.toggle('is-hidden', !match(card, f));
        });
        if (expandBtn) {
          const showBtn = f === 'pinned' || f === 'all';
          expandBtn.hidden = !showBtn;
          if (f === 'pinned') {
            expandBtn.textContent = `Show all ${cards.length} writings (+${cards.length - pinnedCount} more)`;
          } else if (f === 'all') {
            expandBtn.textContent = `Collapse to ${pinnedCount} pinned writings`;
          }
        }
      };

      blogFilters.forEach(btn => btn.addEventListener('click', () => apply(btn.dataset.blogFilter)));
      expandBtn?.addEventListener('click', () => {
        const activeBtn = blogFilters.find(b => b.classList.contains('is-active'));
        const next = activeBtn && activeBtn.dataset.blogFilter === 'all' ? 'pinned' : 'all';
        apply(next);
      });

      const hasPinnedFilter = blogFilters.some(b => b.dataset.blogFilter === 'pinned');
      apply(hasPinnedFilter ? 'pinned' : 'all');
      return;
    }

    if (expandBtn && cards.length) {
      let expanded = false;
      const sync = () => {
        const coreCount = cards.filter(c => c.dataset.core === 'true').length;
        cards.forEach(c => {
          c.classList.toggle('is-hidden', !expanded && c.dataset.core !== 'true');
        });
        expandBtn.textContent = expanded
          ? `Collapse to latest ${coreCount}`
          : `Show all ${cards.length} articles (+${cards.length - coreCount} more)`;
      };
      expandBtn.addEventListener('click', () => {
        expanded = !expanded;
        sync();
      });
      sync();
    }
  }

  /* 9. Embedded Independent-Page Blog Window (04 Blogs) */
  function initBlogWindow() {
    const win = document.getElementById('blog-window');
    const iframe = document.getElementById('blogs-iframe');
    if (!win || !iframe) return;

    const backBtn = document.getElementById('blog-win-back');
    const homeBtn = document.getElementById('blog-win-home');
    const pathEl = document.getElementById('blog-win-path');
    const expandBtn = document.getElementById('blog-win-expand');
    const openLink = document.getElementById('blog-win-open');
    const quickBtns = Array.from(win.querySelectorAll('.blog-quick-pill[data-blog-src]'));

    const INDEX_SRC = './blogs/?embed=1';
    const historyStack = ['/blogs/'];
    let isNavigatingBack = false;

    const normalizeBlogPath = pathname => {
      if (!pathname) return '/blogs/';
      return pathname.replace(/\/index\.html$/, '/');
    };

    const isBlogsIndex = pathname => {
      const p = normalizeBlogPath(pathname);
      return p === '/blogs/' || p === '/blogs';
    };

    const syncQuickPills = pathname => {
      const norm = normalizeBlogPath(pathname);
      quickBtns.forEach(btn => {
        try {
          const target = normalizeBlogPath(new URL(btn.dataset.blogSrc, location.href).pathname);
          btn.classList.toggle('is-active', target === norm || (target !== '/blogs/' && norm.startsWith(target)));
        } catch (_) {
          btn.classList.remove('is-active');
        }
      });
    };

    const navigateTo = src => {
      win.classList.add('is-loading');
      iframe.src = src;
    };

    const syncFromFrame = () => {
      win.classList.remove('is-loading');
      let loc;
      try {
        loc = iframe.contentWindow.location;
        // Guard against nested homepage recursion inside iframe
        if (!loc.pathname.startsWith('/blogs')) {
          navigateTo(INDEX_SRC);
          return;
        }
      } catch (_) {
        return;
      }

      const normPath = normalizeBlogPath(loc.pathname);
      const onIndex = isBlogsIndex(loc.pathname);

      // Sync dark/light theme & embedded class into iframe document (index & sub-articles)
      try {
        const doc = iframe.contentDocument;
        if (doc && doc.documentElement) {
          doc.documentElement.classList.toggle('dark', document.documentElement.classList.contains('dark'));
          doc.documentElement.classList.add('is-embedded');
          if (!onIndex) {
            // Prevent sub-article "Chenxin Li" brand link from nesting homepage inside iframe
            doc.querySelectorAll('a.brand-link').forEach(a => {
              if (a.dataset.embedBound) return;
              a.dataset.embedBound = '1';
              a.addEventListener('click', e => {
                e.preventDefault();
                navigateTo(INDEX_SRC);
              });
            });
            // Mark redundant "Blogs" link in sub-article topbar (outer window already has All Blogs)
            // and style the single language toggle pill cleanly
            doc.querySelectorAll('.topbar-links a').forEach(a => {
              const txt = a.textContent.trim();
              if (/^blogs$/i.test(txt)) {
                a.classList.add('is-embed-redundant');
              } else if (/^(中文|中文阅读|中文版|english|english version)$/i.test(txt)) {
                a.classList.add('is-lang-switch');
              }
            });
          }
        }
      } catch (_) {}

      // Maintain clean internal history stack
      if (isNavigatingBack) {
        isNavigatingBack = false;
      } else if (historyStack[historyStack.length - 1] !== loc.pathname) {
        historyStack.push(loc.pathname);
      }

      if (pathEl) pathEl.textContent = normPath;
      if (openLink) {
        const cleanUrl = new URL(loc.href);
        cleanUrl.searchParams.delete('embed');
        openLink.href = cleanUrl.pathname + cleanUrl.search + cleanUrl.hash;
      }
      if (homeBtn) homeBtn.classList.toggle('is-active', onIndex);
      if (backBtn) backBtn.disabled = onIndex && historyStack.length <= 1;
      syncQuickPills(loc.pathname);
    };

    iframe.addEventListener('load', syncFromFrame);

    homeBtn?.addEventListener('click', () => {
      historyStack.length = 0;
      historyStack.push('/blogs/');
      navigateTo(INDEX_SRC);
    });

    backBtn?.addEventListener('click', () => {
      if (historyStack.length > 1) {
        historyStack.pop();
        const prev = historyStack[historyStack.length - 1] || INDEX_SRC;
        isNavigatingBack = true;
        navigateTo(isBlogsIndex(prev) ? INDEX_SRC : prev);
      } else {
        navigateTo(INDEX_SRC);
      }
    });

    expandBtn?.addEventListener('click', () => {
      const expanded = win.classList.toggle('is-expanded');
      expandBtn.setAttribute('aria-expanded', String(expanded));
      expandBtn.textContent = expanded ? 'Compact' : 'Expand';
    });

    quickBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.blogSrc;
        if (target) navigateTo(target);
      });
    });
  }

  /* 10. Click-to-Copy WeChat Pill */
  function initWechatCopy() {
    const btn = document.getElementById('wechat-copy');
    if (!btn) return;
    const labelEl = btn.querySelector('.wechat-label');
    const orig = labelEl ? labelEl.textContent : 'WeChat';
    let timer = 0;

    btn.addEventListener('click', async () => {
      const id = btn.dataset.wechat || 'jasonchenxinli';
      try {
        await navigator.clipboard.writeText(id);
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = id;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (__) {}
        ta.remove();
      }
      btn.classList.add('is-copied');
      if (labelEl) labelEl.textContent = `Copied: ${id}`;
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove('is-copied');
        if (labelEl) labelEl.textContent = orig;
      }, 2000);
    });
  }

  /* 11. Selected Works Exhibition Switcher (Featured Showcase <-> 4 Threads) */
  function initWorksSwitcher() {
    const switcher = document.querySelector('.works-switcher');
    const panels = Array.from(document.querySelectorAll('.works-view-panel[data-works-panel]'));
    if (!switcher || !panels.length) return;

    const tabs = Array.from(switcher.querySelectorAll('.works-tab[data-works-tab]'));
    const jumpBtns = Array.from(document.querySelectorAll('#works [data-works-tab]:not(.works-tab)'));

    const activate = (target, scrollIntoView = false) => {
      tabs.forEach(tab => {
        const on = tab.dataset.worksTab === target;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', String(on));
      });
      panels.forEach(panel => {
        const show = panel.dataset.worksPanel === target;
        panel.hidden = !show;
        if (show) {
          panel.querySelectorAll('video.reel-video').forEach(v => {
            v.muted = true;
            v.playsInline = true;
            if (v.paused) v.play().catch(() => {});
          });
        }
      });
      if (scrollIntoView) {
        const worksSec = document.getElementById('works');
        if (worksSec) {
          worksSec.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
        }
      }
    };

    tabs.forEach(tab => {
      tab.addEventListener('click', () => activate(tab.dataset.worksTab, false));
    });
    jumpBtns.forEach(btn => {
      btn.addEventListener('click', () => activate(btn.dataset.worksTab, true));
    });

    activate('showcase', false);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initNavAndScroll();
    initSpotlights();
    initScrollReveal();
    initReelVideos();
    initLightbox();
    initWorksSwitcher();
    initPubFilters();
    initWritingControls();
    initBlogWindow();
    initWechatCopy();
  });
})();
