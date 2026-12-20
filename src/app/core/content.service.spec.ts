import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import hubs from '../../../public/assets/content/subject-hubs.json';
import english from '../../../public/assets/content/english-curriculum.json';
import science from '../../../public/assets/content/phase1-science.json';
import math from '../../../public/assets/content/phase1-math-templates.json';
import shopkeeper from '../../../public/assets/content/phase2-shopkeeper.json';
import clock from '../../../public/assets/content/phase2-clock-master.json';
import patternTrain from '../../../public/assets/content/phase2-pattern-train.json';
import wordBuilder from '../../../public/assets/content/phase3-word-builder.json';
import fractions from '../../../public/assets/content/phase3-fractions.json';
import { ContentService } from './content.service';

describe('ContentService', () => {
  let service: ContentService; let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }); service = TestBed.inject(ContentService); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  it('shares in-flight requests and caches validated content', async () => {
    const first = service.load('phase1-science'); const second = service.load('phase1-science');
    expect(service.loading().has('phase1-science')).toBe(true);
    http.expectOne('assets/content/phase1-science.json').flush(science);
    expect(await first).toEqual(science); expect(await second).toEqual(science);
    expect(service.loading().has('phase1-science')).toBe(false);
    expect(await service.load('phase1-science')).toEqual(science);
    http.expectNone('assets/content/phase1-science.json');
  });
  it('reports invalid data and allows a retry', async () => {
    const first = service.load('phase1-science'); http.expectOne('assets/content/phase1-science.json').flush({});
    await expect(first).rejects.toThrow(); expect(service.errors()['phase1-science']).toBeTruthy();
    const retry = service.load('phase1-science'); expect(service.errors()['phase1-science']).toBeUndefined();
    http.expectOne('assets/content/phase1-science.json').flush(science); await expect(retry).resolves.toEqual(science);
  });
  it('reports network errors and clears loading', async () => {
    const request = service.load('phase1-science');
    http.expectOne('assets/content/phase1-science.json').flush('unavailable', { status: 500, statusText: 'Server error' });
    await expect(request).rejects.toBeTruthy(); expect(service.loading().has('phase1-science')).toBe(false); expect(service.errors()['phase1-science']).toBeTruthy();
  });
});

describe('English content loading', () => {
  it('validates and caches the English curriculum', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('english-curriculum');
    expect(service.loading().has('english-curriculum')).toBe(true);
    http.expectOne('assets/content/english-curriculum.json').flush(english);
    expect((await request).grades).toHaveLength(7);
    expect(await service.load('english-curriculum')).toEqual(english);
    http.expectNone('assets/content/english-curriculum.json'); http.verify();
  });
  it('rejects an invalid English pack and permits retry', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('english-curriculum'); http.expectOne('assets/content/english-curriculum.json').flush({});
    await expect(request).rejects.toThrow(); expect(service.errors()['english-curriculum']).toBeTruthy();
    const retry = service.load('english-curriculum'); http.expectOne('assets/content/english-curriculum.json').flush(english);
    await expect(retry).resolves.toEqual(english); http.verify();
  });
});

describe('content errors and retry', () => {
  it('provides an accessible fallback message for a malformed pack and clears it on retry', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const first = service.load('phase1-science');
    http.expectOne('assets/content/phase1-science.json').flush({ ...science, questions: [] });
    await expect(first).rejects.toThrow('Invalid content pack');
    expect(service.errors()['phase1-science']).toBe('Unable to load learning content. Please try again.');
    expect(service.loading().has('phase1-science')).toBe(false);
    const retry = service.load('phase1-science');
    expect(service.errors()['phase1-science']).toBeUndefined();
    http.expectOne('assets/content/phase1-science.json').flush(science);
    await expect(retry).resolves.toEqual(science); http.verify();
  });
});

describe('subject hub pack', () => {
  it('loads and caches validated hub metadata', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('subject-hubs'); http.expectOne('assets/content/subject-hubs.json').flush(hubs);
    expect((await request).subjects).toHaveLength(4); expect(await service.load('subject-hubs')).toEqual(hubs);
    http.expectNone('assets/content/subject-hubs.json'); http.verify();
  });
});

describe('math content loading', () => {
  it('validates and caches the math template pack', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('phase1-math-templates');
    http.expectOne('assets/content/phase1-math-templates.json').flush(math);
    expect((await request).questions.length).toBeGreaterThan(0);
    expect(await service.load('phase1-math-templates')).toEqual(math);
    http.expectNone('assets/content/phase1-math-templates.json'); http.verify();
  });
  it('rejects an invalid math pack and permits retry', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('phase1-math-templates'); http.expectOne('assets/content/phase1-math-templates.json').flush({ ...math, questions: [] });
    await expect(request).rejects.toThrow(); expect(service.errors()['phase1-math-templates']).toBeTruthy();
    const retry = service.load('phase1-math-templates'); http.expectOne('assets/content/phase1-math-templates.json').flush(math);
    await expect(retry).resolves.toEqual(math); http.verify();
  });
});

describe('Shopkeeper Cash content loading', () => {
  it('validates, caches, and retries the Phase 2 pack', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const first = service.load('phase2-shopkeeper');
    http.expectOne('assets/content/phase2-shopkeeper.json').flush(shopkeeper);
    const loaded = await first;
    expect(loaded.grades).toHaveLength(7);
    expect(await service.load('phase2-shopkeeper')).toEqual(shopkeeper);
    http.expectNone('assets/content/phase2-shopkeeper.json');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const retryService = TestBed.inject(ContentService); const retryHttp = TestBed.inject(HttpTestingController);
    const invalid = retryService.load('phase2-shopkeeper'); retryHttp.expectOne('assets/content/phase2-shopkeeper.json').flush({ ...shopkeeper, grades: [] });
    await expect(invalid).rejects.toThrow('Invalid content pack');
    expect(retryService.errors()['phase2-shopkeeper']).toBeTruthy();
    const retry = retryService.load('phase2-shopkeeper'); retryHttp.expectOne('assets/content/phase2-shopkeeper.json').flush(shopkeeper);
    await expect(retry).resolves.toEqual(shopkeeper); retryHttp.verify();
  });
});

describe('Clock Master content loading', () => {
  it('validates and caches the Phase 2 clock pack', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('phase2-clock-master');
    http.expectOne('assets/content/phase2-clock-master.json').flush(clock);
    expect((await request).grades).toHaveLength(7);
    expect(await service.load('phase2-clock-master')).toEqual(clock);
    http.expectNone('assets/content/phase2-clock-master.json'); http.verify();
  });

  it('rejects malformed time data and permits retry', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const invalid = service.load('phase2-clock-master');
    http.expectOne('assets/content/phase2-clock-master.json').flush({ ...clock, grades: [] });
    await expect(invalid).rejects.toThrow('Invalid content pack');
    expect(service.errors()['phase2-clock-master']).toBeTruthy();
    const retry = service.load('phase2-clock-master');
    http.expectOne('assets/content/phase2-clock-master.json').flush(clock);
    await expect(retry).resolves.toEqual(clock); http.verify();
  });
});

describe('Pattern Train content loading', () => {
  it('validates and caches all grade rounds from the Phase 2 pack', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('phase2-pattern-train');
    http.expectOne('assets/content/phase2-pattern-train.json').flush(patternTrain);
    expect((await request).grades).toHaveLength(7);
    expect(await service.load('phase2-pattern-train')).toEqual(patternTrain);
    http.expectNone('assets/content/phase2-pattern-train.json'); http.verify();
  });

  it('rejects a sequence whose answer breaks its rule and permits retry', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const malformed = structuredClone(patternTrain);
    malformed.grades[2].challenges[0].answer = '7';
    const request = service.load('phase2-pattern-train');
    http.expectOne('assets/content/phase2-pattern-train.json').flush(malformed);
    await expect(request).rejects.toThrow('Invalid content pack');
    expect(service.errors()['phase2-pattern-train']).toBeTruthy();
    const retry = service.load('phase2-pattern-train');
    http.expectOne('assets/content/phase2-pattern-train.json').flush(patternTrain);
    await expect(retry).resolves.toEqual(patternTrain); http.verify();
  });
});

describe('Word Builder content loading', () => {
  it('validates and caches all grade rounds from the Phase 3 pack', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('phase3-word-builder');
    http.expectOne('assets/content/phase3-word-builder.json').flush(wordBuilder);
    expect((await request).grades).toHaveLength(7);
    expect(await service.load('phase3-word-builder')).toEqual(wordBuilder);
    http.expectNone('assets/content/phase3-word-builder.json'); http.verify();
  });

  it('rejects malformed tiles and permits a retry', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const malformed = structuredClone(wordBuilder);
    malformed.grades[1].challenges[0].answer = ['x', 'y', 'z'];
    const invalid = service.load('phase3-word-builder');
    http.expectOne('assets/content/phase3-word-builder.json').flush(malformed);
    await expect(invalid).rejects.toThrow('Invalid content pack');
    expect(service.errors()['phase3-word-builder']).toBeTruthy();
    const retry = service.load('phase3-word-builder');
    http.expectOne('assets/content/phase3-word-builder.json').flush(wordBuilder);
    await expect(retry).resolves.toEqual(wordBuilder); http.verify();
  });
});

describe('Fractions content loading', () => {
  it('validates and caches all grade rounds from the Phase 3 pack', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const request = service.load('phase3-fractions'); http.expectOne('assets/content/phase3-fractions.json').flush(fractions);
    expect((await request).grades).toHaveLength(7); expect(await service.load('phase3-fractions')).toEqual(fractions);
    http.expectNone('assets/content/phase3-fractions.json'); http.verify();
  });

  it('rejects malformed fractions and allows a clean retry', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(ContentService); const http = TestBed.inject(HttpTestingController);
    const invalid = structuredClone(fractions); invalid.grades[0].challenges[0].visuals[0].denominator = 0;
    const request = service.load('phase3-fractions'); http.expectOne('assets/content/phase3-fractions.json').flush(invalid);
    await expect(request).rejects.toThrow('Invalid content pack'); expect(service.errors()['phase3-fractions']).toBeTruthy();
    const retry = service.load('phase3-fractions'); http.expectOne('assets/content/phase3-fractions.json').flush(fractions);
    await expect(retry).resolves.toEqual(fractions); http.verify();
  });
});
