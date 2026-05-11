import { GLTFLoader } from "three-stdlib";
import { KTX2Loader } from "three-stdlib";

export function createGLTFLoader(gl) {
  const loader = new GLTFLoader();

  const ktx2Loader = new KTX2Loader()
    .setTranscoderPath("/basis/")
    .detectSupport(gl);

  loader.setKTX2Loader(ktx2Loader);

  return loader;
}
