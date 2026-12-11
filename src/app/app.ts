import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { StatusBar, Style } from '@capacitor/status-bar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html'
})
export class App implements OnInit {
  async ngOnInit() {
    try {
      // Masquer la barre d'état pour un affichage en plein écran total
      await StatusBar.hide();

      // Optionnel : passer en mode overlay si vous souhaitez afficher du contenu sous la barre d'état plus tard
      // await StatusBar.setStyle({ style: Style.Dark });
      // await StatusBar.setOverlaysWebView({ overlay: true });
    } catch (e) {
      console.log('Capacitor StatusBar non disponible sur le web', e);
    }
  }
}