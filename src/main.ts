import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideRouter,
  RouterLink,
  RouterOutlet,
  withHashLocation,
  withInMemoryScrolling,
} from '@angular/router';
import { scenes } from './app/scenes';

@Component({
  selector: 'animation-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
class AnimationRoot {}

@Component({
  imports: [RouterLink, RouterOutlet],
  template: `
    <a routerLink="/" aria-label="Back to gallery">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 12H4m7-7-7 7 7 7" />
      </svg>
      Gallery
    </a>
    <router-outlet />
  `,
  styles: `
    a {
      position: absolute;
      z-index: 2;
      top: calc(clamp(16px, 3.2vw, 32px) + env(safe-area-inset-top));
      left: calc(clamp(16px, 3.2vw, 36px) + env(safe-area-inset-left));
      display: flex;
      align-items: center;
      gap: 9px;
      height: 44px;
      padding: 0 18px 0 14px;
      border: 1px solid #fff5e044;
      border-radius: 30px;
      background: #0f131e8c;
      color: #fff8ed;
      backdrop-filter: blur(14px);
      text-decoration: none;
      font:
        500 15px 'Segoe UI',
        system-ui,
        sans-serif;
    }
    svg {
      width: 20px;
      stroke: currentColor;
      fill: none;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    a:hover {
      background: #242433cf;
    }
    a:focus-visible {
      outline: 2px solid white;
      outline-offset: 3px;
    }
    @media (max-height: 660px) and (orientation: landscape) {
      a {
        top: 10px;
        left: max(12px, env(safe-area-inset-left));
        height: 38px;
      }
    }
  `,
})
class SceneFrame {}

bootstrapApplication(AnimationRoot, {
  providers: [
    provideRouter(
      [
        {
          path: '',
          pathMatch: 'full',
          title: 'Motion Gallery',
          loadComponent: () => import('./app/home').then((m) => m.Home),
        },
        { path: '', component: SceneFrame, children: scenes },
        { path: '**', redirectTo: '' },
      ],
      withHashLocation(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
  ],
}).catch(console.error);
