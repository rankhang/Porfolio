import { RouterLink } from '@angular/router';
import { Component } from '@angular/core';

@Component({
  standalone: true,
  imports: [
    RouterLink
  ],
  selector: 'app-nav-bar',
  templateUrl: './nav-bar.component.html',
  styleUrls: ['./nav-bar.component.css']
})
export class NavBarComponent {}
