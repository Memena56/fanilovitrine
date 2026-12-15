import { Component } from '@angular/core';
import { DiocesesMapComponent } from '../../dioceses-map/dioceses-map.component';

@Component({
  selector: 'app-about-dioceses',
  standalone: true,
  imports: [DiocesesMapComponent],
  templateUrl: './about-dioceses.component.html',
  styleUrl: './about-dioceses.component.css'
})
export class AboutDiocesesComponent {}
