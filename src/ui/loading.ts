/** The screen shown while the city loads. It is already in index.html. */
export class LoadingScreen {
  private readonly root = document.querySelector<HTMLElement>('#loading')!;
  private readonly text = this.root.querySelector<HTMLElement>('p')!;
  private readonly bar = this.root.querySelector<HTMLProgressElement>('progress')!;

  progress(share: number): void {
    this.bar.value = share;
  }

  /** Lets the browser show the new text before the slow work starts. */
  async building(): Promise<void> {
    this.bar.value = 1;
    this.text.textContent = 'Building the city…';
    await new Promise((done) => setTimeout(done, 30));
  }

  done(): void {
    this.root.remove();
  }

  failed(): void {
    this.bar.remove();
    this.text.textContent =
      'The city could not be loaded. Check your internet connection, then reload the page.';
  }
}
