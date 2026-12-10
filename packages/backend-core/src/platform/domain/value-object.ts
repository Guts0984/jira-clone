export abstract class ValueObject<Props extends Record<string, unknown>> {
  protected constructor(protected readonly props: Readonly<Props>) {}

  equals(other: ValueObject<Props> | undefined): boolean {
    if (other === undefined || other.constructor !== this.constructor) {
      return false;
    }
    return Object.keys(this.props).every((key) => Object.is(this.props[key], other.props[key]));
  }
}
