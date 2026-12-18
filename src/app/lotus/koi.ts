import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'lotus-koi',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './koi.html',
  styleUrl: './koi.css',
})
export class LotusKoi {}
