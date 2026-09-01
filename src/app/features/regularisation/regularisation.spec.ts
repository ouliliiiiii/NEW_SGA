import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Regularisation } from './regularisation';

describe('Regularisation', () => {
  let component: Regularisation;
  let fixture: ComponentFixture<Regularisation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Regularisation],
    }).compileComponents();

    fixture = TestBed.createComponent(Regularisation);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
